import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import boardService from "../services/boards";
import { addToast } from "../store/toastSlice";
import ConfirmDialog from "./ConfirmDialog";

const messageOf = (error, fallback) => error?.response?.data?.error ?? fallback;

const roleStyles = {
  editor: "border-blue-500/30 bg-blue-500/10 text-blue-300",
  viewer: "border-slate-500/30 bg-slate-500/10 text-slate-300",
};

const SharePanel = ({ boardId, onClose }) => {
  const dispatch = useDispatch();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("editor");
  const [inviting, setInviting] = useState(false);
  const [pending, setPending] = useState(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    boardService
      .getMembers(boardId)
      .then((data) => {
        if (!cancelled) setMembers(data);
      })
      .catch((err) => {
        if (!cancelled) setError(messageOf(err, "Could not load members."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [boardId]);

  const invite = async (event) => {
    event.preventDefault();

    const trimmed = email.trim();
    if (!trimmed || inviting) return;

    setInviting(true);
    setError(null);

    try {
      await boardService.addMember(boardId, trimmed, role);
      const data = await boardService.getMembers(boardId);
      setMembers(data);
      setEmail("");
      setRole("editor");
      dispatch(addToast("Person added to the board", "success"));
    } catch (err) {
      setError(messageOf(err, "Could not invite that person."));
    } finally {
      setInviting(false);
    }
  };

  const confirmRemove = async () => {
    if (!pending) return;

    setRemoving(true);

    try {
      await boardService.removeMember(boardId, pending.id);
      setMembers((current) => current.filter((m) => m.id !== pending.id));
      dispatch(addToast("Access revoked", "success"));
    } catch (err) {
      dispatch(
        addToast(messageOf(err, "Could not remove that member."), "error"),
      );
    } finally {
      setRemoving(false);
      setPending(null);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[57] bg-black/50" onMouseDown={onClose} />

      <aside className="fixed inset-y-0 right-0 z-[58] flex w-full max-w-sm flex-col border-l border-slate-800 bg-[#0b1120] shadow-2xl">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-5">
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-300">
            Share board
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded p-1 text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="custom-scrollbar flex-1 overflow-y-auto px-5 py-4">
          <p className="text-xs text-slate-500">
            Invite a registered account. Editors can change cards, viewers can
            only look.
          </p>

          {error && (
            <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <form onSubmit={invite} className="mt-4 space-y-2">
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="person@example.com"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
            />

            <div className="flex gap-2">
              <select
                value={role}
                onChange={(event) => setRole(event.target.value)}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>

              <button
                type="submit"
                disabled={inviting}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-60"
              >
                {inviting ? "Adding…" : "Add"}
              </button>
            </div>
          </form>

          <h3 className="mt-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
            People with access
          </h3>

          {loading ? (
            <p className="mt-3 text-sm text-slate-500">Loading…</p>
          ) : members.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              Nobody else has access yet. This board is private to you.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {members.map((member) => (
                <li
                  key={member.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-slate-200">
                      {member.name || member.email}
                    </p>
                    {member.name && (
                      <p className="truncate text-xs text-slate-500">
                        {member.email}
                      </p>
                    )}
                  </div>

                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      roleStyles[member.role] ?? roleStyles.viewer
                    }`}
                  >
                    {member.role}
                  </span>

                  <button
                    onClick={() => setPending(member)}
                    title="Remove access"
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
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      <ConfirmDialog
        open={Boolean(pending)}
        title={pending ? `Remove ${pending.email}?` : ""}
        message="They lose access to this board right away."
        confirmLabel="Remove"
        busy={removing}
        onConfirm={confirmRemove}
        onCancel={() => setPending(null)}
      />
    </>
  );
};

export default SharePanel;
