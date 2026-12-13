import { useState } from "react";
import { Droppable } from "@hello-pangea/dnd";
import AddTask from "./AddTask";
import TaskCard from "./TaskCard";

const Column = ({
  boardId,
  column,
  onEditTask,
  onDeleteTask,
  onRenameColumn,
  onDeleteColumn,
}) => {
  const columnId = (column.id ?? column._id).toString();
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState(column.title);

  const startRenaming = () => {
    setTitle(column.title);
    setRenaming(true);
  };

  const saveTitle = async () => {
    const trimmed = title.trim();

    if (!trimmed || trimmed === column.title) {
      setRenaming(false);
      return;
    }

    await onRenameColumn(columnId, trimmed);
    setRenaming(false);
  };

  return (
    <div className="flex h-full min-h-0 w-80 shrink-0 flex-col rounded-2xl border border-slate-700/50 bg-slate-800/60 shadow-2xl">
      <div className="flex shrink-0 items-center justify-between gap-2 p-4">
        {renaming ? (
          <input
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") saveTitle();
              if (event.key === "Escape") setRenaming(false);
            }}
            className="min-w-0 flex-1 rounded border border-slate-600 bg-slate-800 px-2 py-1 text-xs font-bold text-white outline-none focus:border-blue-500"
          />
        ) : (
          <h2 className="min-w-0 flex-1 truncate text-xs font-bold uppercase tracking-widest text-slate-400">
            {column.title}
          </h2>
        )}

        <span className="rounded bg-slate-700 px-2 py-0.5 text-[10px] text-slate-300">
          {column.tasks.length}
        </span>

        <div className="flex gap-1">
          <button
            onClick={startRenaming}
            title="Rename list"
            className="rounded p-1 text-slate-400 hover:bg-slate-700 hover:text-white"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </button>

          <button
            onClick={() => onDeleteColumn(columnId, column.title)}
            title="Delete list"
            className="rounded p-1 text-slate-400 hover:bg-red-500/10 hover:text-red-400"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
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
        </div>
      </div>

      <Droppable droppableId={columnId}>
        {(provided) => (
          <div
            {...provided.droppableProps}
            ref={provided.innerRef}
            className="custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-2"
          >
            {column.tasks.map((task, index) => (
              <TaskCard
                key={(task.id ?? task._id).toString()}
                task={task}
                index={index}
                onEdit={(item) => onEditTask(columnId, item)}
                onDelete={(item) => onDeleteTask(columnId, item)}
              />
            ))}

            {provided.placeholder}

            <AddTask boardId={boardId} columnId={columnId} />
          </div>
        )}
      </Droppable>
    </div>
  );
};

export default Column;
