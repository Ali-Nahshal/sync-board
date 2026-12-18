import { useState } from "react";
import { useDispatch } from "react-redux";
import boardService from "../services/boards";
import { replaceBoard } from "../store/boardSlice";
import { toErrorMessage } from "../utils/errors";

const priorities = ["low", "medium", "high"];

const EditTask = ({ boardId, columnId, task, onClose }) => {
  const dispatch = useDispatch();
  const [content, setContent] = useState(task.content ?? "");
  const [priority, setPriority] = useState(task.priority ?? "medium");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const taskId = (task.id ?? task._id).toString();

  const handleSave = async (event) => {
    event.preventDefault();
    if (!content.trim() || busy) return;

    setBusy(true);
    setError(null);

    try {
      const board = await boardService.updateTask(boardId, columnId, taskId, {
        content: content.trim(),
        priority,
      });
      dispatch(replaceBoard(board));
      onClose();
    } catch (err) {
      setError(toErrorMessage(err, "Could not save the card."));
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      onMouseDown={onClose}
    >
      <form
        onSubmit={handleSave}
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
      >
        <h2 className="text-lg font-bold text-white">Edit card</h2>

        {error && (
          <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <label
          htmlFor="task-content"
          className="mt-4 block text-xs font-bold uppercase tracking-wider text-slate-500"
        >
          Content
        </label>
        <textarea
          id="task-content"
          autoFocus
          rows="4"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className="mt-2 w-full resize-none rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm text-white outline-none focus:border-blue-500"
        />

        <label
          htmlFor="task-priority"
          className="mt-4 block text-xs font-bold uppercase tracking-wider text-slate-500"
        >
          Priority
        </label>
        <select
          id="task-priority"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
        >
          {priorities.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm text-slate-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditTask;
