const boardsRouter = require("express").Router();
const Board = require("../models/board");
const User = require("../models/user");
const { requireAuth } = require("../middleware/auth");
const { requireBoardAccess } = require("../middleware/boardAccess");
const { validate } = require("../middleware/validate");
const schemas = require("../schemas");
const { publish } = require("../realtime/bus");

const broadcast = (req, board) =>
  publish({
    room: `board:${board.id}`,
    event: "board_updated",
    payload: board,
  });

const findColumn = (board, columnId) => {
  const column = board.columns.id(columnId);
  return column || null;
};

// All board routes require a session
boardsRouter.use(requireAuth);

// List only accessible boards
boardsRouter.get("/", async (req, res) => {
  const boards = await Board.find({
    $or: [{ owner: req.user._id }, { "members.user": req.user._id }],
  });
  res.json(boards);
});

// Create
boardsRouter.post("/", validate(schemas.boardCreate), async (req, res) => {
  const { title } = req.body;
  if (!title) return res.status(400).json({ error: "title missing" });

  const board = await Board.create({
    title,
    owner: req.user._id,
    members: [],
    columns: [
      { title: "To Do", tasks: [] },
      { title: "In Progress", tasks: [] },
      { title: "Done", tasks: [] },
    ],
  });
  res.status(201).json(board);
});

// Read one
boardsRouter.get("/:id", requireBoardAccess("read"), (req, res) => {
  res.json(req.board);
});

// Rename
boardsRouter.patch(
  "/:id",
  requireBoardAccess("owner"),
  validate(schemas.boardRename),
  async (req, res) => {
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: "title missing" });
    req.board.title = title;
    await req.board.save();
    await broadcast(req, req.board);
    res.json(req.board);
  },
);

// Delete
boardsRouter.delete("/:id", requireBoardAccess("owner"), async (req, res) => {
  const id = req.board.id;
  await req.board.deleteOne();

  await publish({
    room: `board:${id}`,
    event: "board_deleted",
    payload: id,
  });

  res.status(204).end();
});

// Add column
boardsRouter.post(
  "/:id/columns",
  requireBoardAccess("write"),
  validate(schemas.columnCreate),
  async (req, res) => {
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: "title missing" });

    req.board.columns.push({ title, tasks: [] });
    await req.board.save();
    await broadcast(req, req.board);
    res.status(201).json(req.board.columns[req.board.columns.length - 1]);
  },
);

// Rename column
boardsRouter.patch(
  "/:id/columns/:columnId",
  requireBoardAccess("write"),
  validate(schemas.columnRename),
  async (req, res) => {
    const column = findColumn(req.board, req.params.columnId);
    if (!column) return res.status(404).json({ error: "column not found" });
    if (!req.body.title)
      return res.status(400).json({ error: "title missing" });

    column.title = req.body.title;
    await req.board.save();
    await broadcast(req, req.board);
    res.json(req.board);
  },
);

// Delete column
boardsRouter.delete(
  "/:id/columns/:columnId",
  requireBoardAccess("write"),
  validate(schemas.columnRename),
  async (req, res) => {
    const column = findColumn(req.board, req.params.columnId);
    if (!column) return res.status(404).json({ error: "column not found" });

    column.deleteOne();
    await req.board.save();
    await broadcast(req, req.board);
    res.status(204).end();
  },
);

// Add task
boardsRouter.post(
  "/:id/columns/:columnId/tasks",
  requireBoardAccess("write"),
  validate(schemas.taskCreate),
  async (req, res) => {
    const { content, priority } = req.body;
    const column = findColumn(req.board, req.params.columnId);
    if (!column) return res.status(404).json({ error: "column not found" });
    if (!content) return res.status(400).json({ error: "content missing" });

    column.tasks.push({ content, priority });
    await req.board.save();
    await broadcast(req, req.board);
    res.status(201).json(req.board);
  },
);

// Edit task
boardsRouter.patch(
  "/:id/columns/:columnId/tasks/:taskId",
  requireBoardAccess("write"),
  validate(schemas.taskUpdate),
  async (req, res) => {
    const column = findColumn(req.board, req.params.columnId);
    if (!column) return res.status(404).json({ error: "column not found" });

    const task = column.tasks.id(req.params.taskId);
    if (!task) return res.status(404).json({ error: "task not found" });

    if (typeof req.body.content === "string") task.content = req.body.content;
    if (req.body.priority) task.priority = req.body.priority;

    await req.board.save();
    await broadcast(req, req.board);
    res.json(req.board);
  },
);

// Delete task
boardsRouter.delete(
  "/:id/columns/:columnId/tasks/:taskId",
  requireBoardAccess("write"),
  async (req, res) => {
    const column = findColumn(req.board, req.params.columnId);
    if (!column) return res.status(404).json({ error: "column not found" });

    const task = column.tasks.id(req.params.taskId);
    if (!task) return res.status(404).json({ error: "task not found" });

    task.deleteOne();
    await req.board.save();
    await broadcast(req, req.board);
    res.status(204).end();
  },
);

// List members with profile info (owner)
boardsRouter.get(
  "/:id/members",
  requireBoardAccess("owner"),
  async (req, res) => {
    const board = await req.board.populate("members.user", "email name");

    res.json(
      board.members
        .filter((m) => m.user)
        .map((m) => ({
          id: m.user.id,
          email: m.user.email,
          name: m.user.name,
          role: m.role,
        })),
    );
  },
);

// Add member (owner)
boardsRouter.post(
  "/:id/members",
  requireBoardAccess("owner"),
  validate(schemas.memberAdd),
  async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "email missing" });

    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user) return res.status(404).json({ error: "user not registered" });

    const uid = user._id.toString();
    if (req.board.owner.toString() === uid) {
      return res.status(409).json({ error: "owner is already a member" });
    }
    if (req.board.members.some((m) => m.user.toString() === uid)) {
      return res.status(409).json({ error: "already a member" });
    }

    const role = req.body.role === "viewer" ? "viewer" : "editor";
    req.board.members.push({ user: user._id, role });
    await req.board.save();
    await broadcast(req, req.board);

    await publish({
      room: `user:${uid}`,
      event: "membership_changed",
      payload: {
        boardId: req.board.id,
        title: req.board.title,
        action: "added",
      },
    });

    res.status(201).json(req.board);
  },
);

// Remove member (owner)
boardsRouter.delete(
  "/:id/members/:userId",
  requireBoardAccess("owner"),
  async (req, res) => {
    req.board.members = req.board.members.filter(
      (m) => m.user.toString() !== req.params.userId,
    );
    await req.board.save();
    await broadcast(req, req.board);

    const userId = req.params.userId;

    await publish({
      room: `user:${userId}`,
      event: "board_revoke",
      payload: {
        boardId: req.board.id,
      },
    });

    await publish({
      room: `user:${userId}`,
      event: "membership_changed",
      payload: {
        boardId: req.board.id,
        title: req.board.title,
        action: "removed",
      },
    });

    res.status(204).end();
  },
);

module.exports = boardsRouter;
