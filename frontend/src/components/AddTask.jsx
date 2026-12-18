import { useState } from "react";
import { useDispatch } from "react-redux";
import boardService from "../services/boards";
import { setBoard } from "../store/boardSlice";
import { addToast } from "../store/toastSlice";
import { toErrorMessage } from "../utils/errors";

const priorities = ["low", "medium", "high"];

const AddTask = ({ boardId, columnId }) => {
  const dispatch = useDispatch();
  const [text, setText] = useState("");
  const [priority, setPriority] = useState("medium");
  const [isAdding, setIsAdding] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleAdd = async (event) => {
    if (event) event.preventDefault();
    if (!text.trim() || busy) return;

    setBusy(true);

    try {
      const board = await boardService.addTask(boardId, columnId, {
        content: text.trim(),
        priority,
      });
      dispatch(setBoard(board));
      setText("");
      setPriority("medium");
      setIsAdding(false);
    } catch (error) {
      dispatch(
        addToast(
          toErrorMessage(error, "Could not add the card."),
          "error",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  if (!isAdding) {
    return (
      <button
        onClick={() => setIsAdding(true)}
        className="mt-2 w-full cursor-pointer rounded-lg p-2 text-left text-sm font-medium text-slate-400 transition-colors hover:bg-slate-700 hover:text-slate-200"
      >
        + Add a card
      </button>
    );
  }

  return (
    <form onSubmit={handleAdd} className="mt-2">
      <textarea
        autoFocus
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Enter a title for this card..."
        className="w-full resize-none rounded-lg border border-blue-500 bg-slate-700 p-3 text-sm text-slate-100 shadow-inner outline-none"
        rows="3"
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            handleAdd(event);
          }
        }}
      />

      <div className="mt-2 flex items-center gap-2">
        <select
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          title="Priority"
          className="rounded-md border border-slate-600 bg-slate-700 px-2 py-1.5 text-xs text-slate-200 outline-none"
        >
          {priorities.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-bold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
        >
          Add card
        </button>

        <button
          type="button"
          onClick={() => setIsAdding(false)}
          className="px-3 py-1.5 text-sm text-slate-400 hover:text-slate-200"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export default AddTask;
