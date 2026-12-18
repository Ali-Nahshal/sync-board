import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { register } from "../store/authSlice";
import { toErrorMessage } from "../utils/errors";

const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const status = useSelector((state) => state.auth.status);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const result = await dispatch(register({ name, email, password }));

    setBusy(false);

    if (register.rejected.match(result)) {
      setError(toErrorMessage(result.payload, "Registration failed"));
      return;
    }

    navigate("/", { replace: true });
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#0b1120] px-4 text-white">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900/60 p-8 shadow-2xl"
      >
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="mt-1 text-sm text-slate-400">
          Boards you create are private until you invite people.
        </p>

        {error && (
          <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <label
          htmlFor="name"
          className="mt-5 block text-xs font-bold uppercase tracking-wider text-slate-500"
        >
          Name (optional)
        </label>
        <input
          id="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />

        <label
          htmlFor="email"
          className="mt-4 block text-xs font-bold uppercase tracking-wider text-slate-500"
        >
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />

        <label
          htmlFor="password"
          className="mt-4 block text-xs font-bold uppercase tracking-wider text-slate-500"
        >
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
        <p className="mt-1 text-[11px] text-slate-500">
          At least 8 characters.
        </p>

        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-lg bg-blue-600 py-2 text-sm font-bold transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Creating account…" : "Create account"}
        </button>

        <p className="mt-4 text-center text-xs text-slate-500">
          Already registered?{" "}
          <Link
            to="/login"
            className="font-bold text-blue-400 hover:text-blue-300"
          >
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
};

export default Register;
