import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import boardService from "../services/boards";
import { logout } from "../store/authSlice";
import { setAllBoards, setBoard } from "../store/boardSlice";
import Board from "./Board";
import CreateBoard from "./CreateBoard";
import EmptyState from "./EmptyState";
import ErrorBoundary from "./ErrorBoundary";
import socket from "../services/socket";
import { addToast } from "../store/toastSlice";
import Splash from "./Splash";

const idOf = (board) => board?.id ?? board?._id;

const Workspace = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();

  const boards = useSelector((state) => state.board.allBoards);
  const board = useSelector((state) => state.board.data);
  const user = useSelector((state) => state.auth.user);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    boardService
      .getAll()
      .then((data) => {
        if (cancelled) return;
        dispatch(setAllBoards(data));
        setError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Could not load your boards.");
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dispatch, reloadKey]);

  useEffect(() => {
    if (loading || boards.length === 0) return;

    const first = idOf(boards[0]);
    const target = boards.find((item) => idOf(item) === id);

    if (!id || !target) {
      navigate(`/boards/${first}`, { replace: true });
      return;
    }

    dispatch(setBoard(target));
  }, [id, boards, loading, dispatch, navigate]);

  useEffect(() => {
    document.title = board ? `${board.title} | Sync Board` : "Sync Board";
  }, [board]);

  useEffect(() => {
    socket.connect();

    const onMembership = (payload) => {
      const { title, action } = payload ?? {};

      boardService
        .getAll()
        .then((data) => {
          dispatch(setAllBoards(data));

          if (action === "added") {
            dispatch(addToast(`You now have access to "${title}"`, "success"));
          }

          if (action === "removed") {
            dispatch(addToast(`Access to "${title}" was removed`, "info"));
          }
        })
        .catch(() => {});
    };

    socket.on("membership_changed", onMembership);

    return () => {
      socket.off("membership_changed", onMembership);
      socket.disconnect();
    };
  }, [dispatch]);

  const renderMain = () => {
    if (loading) return <Splash label="Loading your workspace…" />;

    if (error) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
          <p className="text-sm text-red-300">{error}</p>
          <button
            onClick={() => {
              setLoading(true);
              setError(null);
              setReloadKey((key) => key + 1);
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold hover:bg-blue-500"
          >
            Try again
          </button>
        </div>
      );
    }

    if (boards.length === 0) return <EmptyState />;
    if (!id) return null;

    return (
      <ErrorBoundary key={id}>
        <Board boardId={id} />
      </ErrorBoundary>
    );
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#0b1120] text-white">
      <nav className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-800/60 bg-slate-900/40 px-4 sm:px-6">
        <div className="mr-2 hidden shrink-0 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 sm:block">
          Workspaces
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-3 overflow-x-auto py-2">
          {boards.map((item) => {
            const boardId = idOf(item);
            const active = boardId === id;
            return (
              <button
                key={boardId}
                onClick={() => navigate(`/boards/${boardId}`)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                {item.title}
              </button>
            );
          })}

          <div className="shrink-0">
            <CreateBoard />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden text-xs text-slate-500 md:inline">
            {user?.email}
          </span>
          <button
            onClick={() => dispatch(logout())}
            className="rounded-lg px-2 py-1 text-xs font-bold text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
          >
            Log out
          </button>
        </div>
      </nav>

      <main className="relative flex-1 overflow-hidden">{renderMain()}</main>
    </div>
  );
};

export default Workspace;
