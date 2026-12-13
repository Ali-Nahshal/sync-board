const Splash = ({ label = "Loading…" }) => (
  <div className="flex h-dvh w-full items-center justify-center bg-[#0b1120] text-slate-400">
    <div className="flex flex-col items-center gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />
      <p className="text-sm">{label}</p>
    </div>
  </div>
);

export default Splash;
