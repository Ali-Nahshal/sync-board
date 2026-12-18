const http = require("http");
const { Server } = require("socket.io");
const { io: ioc } = require("socket.io-client");
const app = require("../app");
const { registerSocketHandlers } = require("../socket");
const { register, withIp } = require("./helpers");
const { attachRealtimeBus } = require("../realtime/bus");

const idOf = (doc) => doc?.id ?? doc?._id?.toString();

const cookieFrom = (res) => {
  const raw = (res.headers["set-cookie"] || []).find((c) =>
    c.startsWith("sb_session="),
  );
  return raw ? raw.split(";")[0] : null;
};

const startServer = () =>
  new Promise((resolve) => {
    const httpServer = http.createServer(app);
    const io = new Server(httpServer, {
      cors: { origin: true, credentials: true },
    });
    app.set("io", io);
    registerSocketHandlers(io);
    attachRealtimeBus(io);
    httpServer.listen(0, "127.0.0.1", () => {
      const { port } = httpServer.address();
      resolve({
        httpServer,
        io,
        url: `http://127.0.0.1:${port}`,
      });
    });
  });

const waitForConnect = (socket) =>
  new Promise((resolve, reject) => {
    if (socket.connected) return resolve();
    socket.once("connect", resolve);
    socket.once("connect_error", reject);
  });

const connectClient = async (url, cookie) => {
  const socket = ioc(url, {
    transports: ["websocket"],
    extraHeaders: cookie ? { cookie } : {},
    forceNew: true,
    reconnection: false,
  });
  await waitForConnect(socket);
  return socket;
};

const joinBoard = (socket, boardId) =>
  new Promise((resolve) => socket.emit("join_board", boardId, resolve));

const moveTask = (socket, payload) =>
  new Promise((resolve) => socket.emit("move_task", payload, resolve));

const waitFor = (socket, event, timeoutMs = 5000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`timed out waiting for ${event}`)),
      timeoutMs,
    );
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });

describe("socket realtime", () => {
  let httpServer;
  let io;
  let url;

  beforeAll(async () => {
    const started = await startServer();
    httpServer = started.httpServer;
    io = started.io;
    url = started.url;
  });

  afterAll(async () => {
    if (io) io.close();
    if (httpServer) await new Promise((resolve) => httpServer.close(resolve));
  });

  test("two members receive board_updated when a task is moved", async () => {
    const { agent: ownerAgent, res: ownerRes } = await register({
      email: "sock-owner@test.com",
    });
    const { res: memberRes, payload: memberPayload } = await register({
      email: "sock-member@test.com",
    });

    const ownerCookie = cookieFrom(ownerRes);
    const memberCookie = cookieFrom(memberRes);

    const boardRes = await withIp(ownerAgent.post("/api/boards")).send({
      title: "Realtime board",
    });
    expect(boardRes.status).toBe(201);
    const board = boardRes.body;
    const boardId = idOf(board);
    const fromColumnId = idOf(board.columns[0]);
    const toColumnId = idOf(board.columns[1]);

    const invite = await withIp(
      ownerAgent.post(`/api/boards/${boardId}/members`),
    ).send({ email: memberPayload.email, role: "editor" });
    expect(invite.status).toBe(201);

    const taskRes = await withIp(
      ownerAgent.post(`/api/boards/${boardId}/columns/${fromColumnId}/tasks`),
    ).send({ content: "Move me", priority: "medium" });
    expect(taskRes.status).toBe(201);
    const taskId = idOf(
      taskRes.body.columns.find((c) => idOf(c) === fromColumnId).tasks[0],
    );

    const ownerSocket = await connectClient(url, ownerCookie);
    const memberSocket = await connectClient(url, memberCookie);

    try {
      const [joinA, joinB] = await Promise.all([
        joinBoard(ownerSocket, boardId),
        joinBoard(memberSocket, boardId),
      ]);
      expect(joinA).toEqual({ ok: true });
      expect(joinB).toEqual({ ok: true });

      const memberSaw = waitFor(memberSocket, "board_updated");

      const ack = await moveTask(ownerSocket, {
        boardId,
        source: { droppableId: fromColumnId, index: 0 },
        destination: { droppableId: toColumnId, index: 0 },
      });

      expect(ack.ok).toBe(true);

      const updated = await memberSaw;
      expect(idOf(updated)).toBe(boardId);
      const from = updated.columns.find((c) => idOf(c) === fromColumnId);
      const to = updated.columns.find((c) => idOf(c) === toColumnId);
      expect(from.tasks).toHaveLength(0);
      expect(to.tasks.some((t) => idOf(t) === taskId)).toBe(true);
    } finally {
      ownerSocket.disconnect();
      memberSocket.disconnect();
    }
  });

  test("outsider cannot join another user's board room", async () => {
    const { agent: ownerAgent, res: ownerRes } = await register({
      email: "sock-owner2@test.com",
    });
    const { res: outsiderRes } = await register({
      email: "sock-outsider@test.com",
    });

    const boardRes = await withIp(ownerAgent.post("/api/boards")).send({
      title: "Private board",
    });
    const boardId = idOf(boardRes.body);

    const outsiderSocket = await connectClient(url, cookieFrom(outsiderRes));

    try {
      const ack = await joinBoard(outsiderSocket, boardId);
      expect(ack).toEqual({ error: "forbidden" });
    } finally {
      outsiderSocket.disconnect();
    }
  });

  test("move_task returns an error ack for a bad index", async () => {
    const { agent: ownerAgent, res: ownerRes } = await register({
      email: "sock-owner3@test.com",
    });

    const boardRes = await withIp(ownerAgent.post("/api/boards")).send({
      title: "Bad move board",
    });
    const board = boardRes.body;
    const boardId = idOf(board);
    const fromColumnId = idOf(board.columns[0]);
    const toColumnId = idOf(board.columns[1]);

    const socket = await connectClient(url, cookieFrom(ownerRes));

    try {
      const join = await joinBoard(socket, boardId);
      expect(join).toEqual({ ok: true });

      const ack = await moveTask(socket, {
        boardId,
        source: { droppableId: fromColumnId, index: 99 },
        destination: { droppableId: toColumnId, index: 0 },
      });

      expect(ack.error).toBe("bad index");
    } finally {
      socket.disconnect();
    }
  });
});
