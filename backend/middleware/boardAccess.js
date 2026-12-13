const Board = require("../models/board");

function requireBoardAccess(mode = "read") {
  return async (req, res, next) => {
    const board = await Board.findById(req.params.id);
    if (!board) return res.status(404).json({ error: "board not found" });

    const uid = req.user._id.toString();
    const isOwner = board.owner.toString() === uid;
    const member = board.members.find((m) => m.user.toString() === uid);

    if (!isOwner && !member)
      return res.status(403).json({ error: "forbidden" });
    if (mode === "owner" && !isOwner)
      return res.status(403).json({ error: "forbidden" });
    if (mode === "write" && !isOwner && member?.role !== "editor") {
      return res.status(403).json({ error: "forbidden" });
    }

    req.board = board;
    next();
  };
}

module.exports = { requireBoardAccess };
