import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import boardService from "../services/boards";
import { addBoard } from "../store/boardSlice";
import { addToast } from "../store/toastSlice";
import { toErrorMessage } from "../utils/errors";

const CreateBoard = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const newBoard = await boardService.create(title);
      dispatch(addBoard(newBoard));
      navigate(`/boards/${newBoard.id ?? newBoard._id}`);
      setTitle("");
      setIsEditing(false);
    } catch (error) {
      dispatch(
        addToast(
          toErrorMessage(error, "Could not create the board."),
          "error",
        ),
      );
    }
  };

  if (!isEditing) {
    return (
      <button
        onClick={() => setIsEditing(true)}
        className="ml-4 px-3 py-1.5 cursor-pointer border border-dashed border-slate-700 rounded-lg text-xs text-slate-500 hover:border-blue-500/50 hover:text-blue-400 hover:bg-blue-500/5 transition-all flex items-center gap-2"
      >
        <span className="text-lg leading-none">+</span>
        New Board
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="ml-4 flex items-center gap-2">
      <input
        autoFocus
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Board name..."
        className="bg-slate-800 border border-slate-700 text-white text-xs rounded-md px-2 py-1.5 focus:outline-none focus:border-blue-500 w-50"
        onBlur={() => !title && setIsEditing(false)}
      />
      <div className="flex gap-1">
        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold px-2 py-1.5 rounded uppercase cursor-pointer"
        >
          Create
        </button>
        <button
          type="button"
          onClick={() => setIsEditing(false)}
          className="text-slate-500 hover:text-red-600 px-1 cursor-pointer"
        >
          ✕
        </button>
      </div>
    </form>
  );
};

export default CreateBoard;
