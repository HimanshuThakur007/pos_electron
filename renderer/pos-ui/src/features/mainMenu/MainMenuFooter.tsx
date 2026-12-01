export default function MainMenuFooter() {
  return (
    <footer className="w-full py-2 sm:py-3 shrink-0 z-10 flex justify-center items-center text-slate-500 text-xs sm:text-sm gap-4 sm:gap-8 opacity-80 hover:opacity-100 transition-opacity">
      <div className="flex items-center gap-2.5">
        <div className="flex gap-1">
          <kbd className="px-2 py-0.5 bg-white border border-slate-300/90 rounded shadow-xs text-xs font-mono font-bold text-slate-700">
            &uarr;
          </kbd>
          <kbd className="px-2 py-0.5 bg-white border border-slate-300/90 rounded shadow-xs text-xs font-mono font-bold text-slate-700">
            &darr;
          </kbd>
          <kbd className="px-2 py-0.5 bg-white border border-slate-300/90 rounded shadow-xs text-xs font-mono font-bold text-slate-700">
            &larr;
          </kbd>
          <kbd className="px-2 py-0.5 bg-white border border-slate-300/90 rounded shadow-xs text-xs font-mono font-bold text-slate-700">
            &rarr;
          </kbd>
        </div>
        <span className="font-semibold text-slate-500">Navigate</span>
      </div>
      <div className="flex items-center gap-2">
        <kbd className="px-2.5 py-0.5 bg-white border border-slate-300/90 rounded shadow-xs text-xs font-mono font-bold text-slate-700">
          Enter
        </kbd>
        <span className="font-semibold text-slate-500">Select</span>
      </div>
      <div className="flex items-center gap-2">
        <kbd className="px-2.5 py-0.5 bg-white border border-slate-300/90 rounded shadow-xs text-xs font-mono font-bold text-slate-700">
          F10
        </kbd>
        <span className="font-semibold text-slate-500">Logout</span>
      </div>
    </footer>
  );
}
