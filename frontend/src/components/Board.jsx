import { DragDropContext } from "@hello-pangea/dnd";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import boardService from "../services/boards";
import socket from "../services/socket";
import {
  deleteBoard,
  moveTask,
  removeTask,
  replaceBoard,
} from "../store/boardSlice";
import AddColumn from "./AddColumn";
import Column from "./Column";
import EditTask from "./EditTask";

const idOf = (value) => value?.id ?? value?._id;

const Board = ({ boardId }) => {
  const dispatch = useDispatch();
  const board = useSelector((state) => state.board.data);

  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    boardService
      .getById(boardId)
      .then((data) => {
        if (!cancelled) dispatch(replaceBoard(data));
      })
      .catch(() => {
        if (!cancelled) setError("Could not load this board.");
      });

    socket.connect();

    const join = () => {
      socket.emit("join_board", boardId, (response) => {
        if (response?.error) console.warn("join_board:", response.error);
      });
    };

    const onBoard = (updated) => {
      if (idOf(updated) !== boardId) return;
      dispatch(replaceBoard(updated));
    };

    const onDeleted = (deletedId) => dispatch(deleteBoard(deletedId));

    join();
    socket.on("connect", join);
    socket.on("board_updated", onBoard);
    socket.on("board_deleted", onDeleted);

    return () => {
      cancelled = true;
      socket.off("connect", join);
      socket.off("board_updated", onBoard);
      socket.off("board_deleted", onDeleted);
      socket.emit("leave_board", boardId);
      socket.disconnect();
    };
  }, [boardId, dispatch]);

  const onDragEnd = (result) => {
    const { destination, source } = result;

    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    dispatch(moveTask({ source, destination }));

    socket.emit("move_task", { boardId, source, destination }, (response) => {
      if (response?.error) {
        boardService
          .getById(boardId)
          .then((data) => dispatch(replaceBoard(data)));
      }
    });
  };

  const handleDeleteTask = async (columnId, task) => {
    if (!window.confirm("Delete this card?")) return;

    const taskId = (task.id ?? task._id).toString();

    try {
      await boardService.deleteTask(boardId, columnId, taskId);
      dispatch(removeTask({ columnId, taskId }));
    } catch {
      setError("Could not delete the card.");
    }
  };

  const handleRenameColumn = async (columnId, newTitle) => {
    try {
      const updated = await boardService.renameColumn(
        boardId,
        columnId,
        newTitle,
      );
      dispatch(replaceBoard(updated));
    } catch {
      setError("Could not rename the list.");
    }
  };

  const handleDeleteColumn = async (columnId, columnTitle) => {
    if (!window.confirm(`Delete "${columnTitle}" and all of its cards?`))
      return;

    try {
      await boardService.deleteColumn(boardId, columnId);
      const updated = await boardService.getById(boardId);
      dispatch(replaceBoard(updated));
    } catch {
      setError("Could not delete the list.");
    }
  };

  const saveBoardTitle = async () => {
    const trimmed = title.trim();

    if (!trimmed || trimmed === board.title) {
      setRenaming(false);
      return;
    }

    try {
      const updated = await boardService.rename(boardId, trimmed);
      dispatch(replaceBoard(updated));
      setRenaming(false);
    } catch {
      setError("Could not rename the board.");
      setRenaming(false);
    }
  };

  const handleDeleteBoard = async () => {
    if (!window.confirm(`Delete "${board.title}"? This cannot be undone.`)) {
      return;
    }

    try {
      await boardService.delete(boardId);
      dispatch(deleteBoard(boardId));
    } catch {
      setError("Could not delete the board.");
    }
  };

  if (!board || idOf(board) !== boardId) {
    return <div className="p-8 text-slate-400">Loading board...</div>;
  }

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex h-full w-full flex-col overflow-hidden bg-transparent">
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/50 px-4 backdrop-blur-md sm:px-8">
          {renaming ? (
            <input
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") saveBoardTitle();
                if (event.key === "Escape") setRenaming(false);
              }}
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-lg font-bold text-white outline-none focus:border-blue-500"
            />
          ) : (
            <button
              onClick={() => {
                setTitle(board.title);
                setRenaming(true);
              }}
              title="Rename board"
              className="min-w-0 flex-1 truncate text-left text-xl font-bold text-blue-300 hover:text-blue-200"
            >
              {board.title}
            </button>
          )}

          <button
            onClick={handleDeleteBoard}
            title="Delete board"
            className="group ml-2 shrink-0 rounded-lg p-2 text-slate-500 transition-all hover:bg-red-500/10 hover:text-red-500"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </header>

        {error && (
          <div className="flex items-center justify-between gap-4 border-b border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-300">
            <span>{error}</span>
            <button
              onClick={() => setError(null)}
              className="font-bold hover:text-red-200"
            >
              ×
            </button>
          </div>
        )}

        <main className="min-h-0 flex-1 overflow-x-auto">
          <div className="flex h-full min-w-max items-stretch gap-6 p-4 sm:p-6">
            {board.columns.map((column) => (
              <Column
                key={(column.id ?? column._id).toString()}
                boardId={boardId}
                column={column}
                onEditTask={(columnId, task) => setEditing({ columnId, task })}
                onDeleteTask={handleDeleteTask}
                onRenameColumn={handleRenameColumn}
                onDeleteColumn={handleDeleteColumn}
              />
            ))}

            <AddColumn boardId={boardId} />
          </div>
        </main>
      </div>

      {editing && (
        <EditTask
          boardId={boardId}
          columnId={editing.columnId}
          task={editing.task}
          onClose={() => setEditing(null)}
        />
      )}
    </DragDropContext>
  );
};

export default Board;
