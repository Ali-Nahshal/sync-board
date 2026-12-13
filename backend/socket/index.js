const Board = require("../models/board");

function registerSocketHandlers(io) {
  io.on("connection", (socket) => {
    console.log("user connected:", socket.id);

    socket.on("join_board", (boardId) => {
      socket.join(`board:${boardId}`);
    });

    socket.on("leave_board", (boardId) => {
      socket.leave(`board:${boardId}`);
    });

    socket.on("move_task", async ({ boardId, source, destination }) => {
      try {
        const board = await Board.findById(boardId);
        if (!board) return;

        const sourceCol = board.columns.id(source.droppableId);
        const destCol = board.columns.id(destination.droppableId);
        if (!sourceCol || !destCol) return;

        const [task] = sourceCol.tasks.splice(source.index, 1);
        if (!task) return;
        destCol.tasks.splice(destination.index, 0, task);

        await board.save();
        io.to(`board:${boardId}`).emit("board_updated", board.toJSON());
      } catch (error) {
        console.error("Socket Move Task Error:", error.message);
      }
    });

    socket.on("disconnect", () => {
      console.log("user disconnected");
    });
  });
}

module.exports = { registerSocketHandlers };
