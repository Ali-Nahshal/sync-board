const jwt = require("jsonwebtoken");
const config = require("../utils/config");
const Board = require("../models/board");
const { publish: defaultPublish } = require("../realtime/bus");

// `cookie` v2 is ESM-only, which Vercel's CommonJS runtime cannot require().
// Parse the small session cookie header here instead.
function parseCookies(header) {
  const cookies = Object.create(null);

  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;

    const name = part.slice(0, separator).trim();
    if (!name || cookies[name] !== undefined) continue;

    const rawValue = part.slice(separator + 1).trim();
    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      cookies[name] = rawValue;
    }
  }

  return cookies;
}

function userIdFromSocket(socket) {
  const raw = socket.handshake.headers.cookie;
  if (!raw) return null;
  const token = parseCookies(raw).sb_session;
  if (!token) return null;
  try {
    return jwt.verify(token, config.JWT_SECRET).sub;
  } catch {
    return null;
  }
}

async function getAccess(boardId, userId) {
  const board = await Board.findById(boardId);
  if (!board) return null;

  const uid = userId.toString();
  const isOwner = board.owner.toString() === uid;
  const member = board.members.find((m) => m.user.toString() === uid);
  if (!isOwner && !member) return null;

  return { board, canWrite: isOwner || member?.role === "editor" };
}

function registerSocketHandlers(io, publish = defaultPublish) {
  io.use((socket, next) => {
    const userId = userIdFromSocket(socket);
    if (!userId) return next(new Error("unauthorized"));
    socket.userId = userId;
    next();
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on("join_board", async (boardId, ack) => {
      try {
        const access = await getAccess(boardId, socket.userId);
        if (!access) return ack?.({ error: "forbidden" });

        for (const room of socket.rooms) {
          if (room !== socket.id && room !== `user:${socket.userId}`) {
            socket.leave(room);
          }
        }
        socket.join(`board:${boardId}`);
        ack?.({ ok: true });
      } catch {
        ack?.({ error: "bad request" });
      }
    });

    socket.on("leave_board", (boardId) => {
      socket.leave(`board:${boardId}`);
    });

    socket.on("move_task", async (payload, ack) => {
      try {
        const { boardId, source, destination } = payload ?? {};

        const access = await getAccess(boardId, socket.userId);
        if (!access) return ack?.({ error: "forbidden" });
        if (!access.canWrite) return ack?.({ error: "forbidden" });

        const { board } = access;
        const from = board.columns.id(source?.droppableId);
        const to = board.columns.id(destination?.droppableId);
        if (!from || !to) return ack?.({ error: "bad columns" });

        const validIndex =
          Number.isInteger(source?.index) &&
          Number.isInteger(destination?.index) &&
          source.index >= 0 &&
          source.index < from.tasks.length &&
          destination.index >= 0;
        if (!validIndex) return ack?.({ error: "bad index" });

        const [task] = from.tasks.splice(source.index, 1);
        if (!task) return ack?.({ error: "bad index" });
        to.tasks.splice(Math.min(destination.index, to.tasks.length), 0, task);

        await board.save();
        const json = board.toJSON();

        await publish({
          room: `board:${boardId}`,
          event: "board_updated",
          payload: json,
        });

        ack?.({ ok: true, board: json });
      } catch {
        ack?.({ error: "move failed" });
      }
    });
  });
}

module.exports = { registerSocketHandlers };
