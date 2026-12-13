import { Draggable } from "@hello-pangea/dnd";

const badgeClasses = {
  low: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  medium: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  high: "border-red-500/30 bg-red-500/10 text-red-300",
};

const TaskCard = ({ task, index, onEdit, onDelete }) => {
  const taskId = (task.id ?? task._id).toString();
  const priority = task.priority ?? "medium";
  const badge = badgeClasses[priority] ?? badgeClasses.medium;

  return (
    <Draggable draggableId={taskId} index={index}>
      {(provided) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className="group relative rounded-xl border border-slate-700/50 bg-slate-800/80 p-4"
        >
          <p className="pr-16 text-sm text-slate-200">{task.content}</p>

          <span
            className={`mt-3 inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${badge}`}
          >
            {priority}
          </span>

          <div className="absolute right-2 top-2 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
            <button
              onClick={() => onEdit(task)}
              title="Edit card"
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
              onClick={() => onDelete(task)}
              title="Delete card"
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
      )}
    </Draggable>
  );
};

export default TaskCard;
