import { MdAccessTime, MdSettings, MdClose, MdErrorOutline } from "react-icons/md";
import { type TimeValidationResult } from "../../core/utils/timeValidation";

interface TimeMismatchModalProps {
  timeData: TimeValidationResult;
  onClose: () => void;
  onRetry?: () => void;
}

export function TimeMismatchModal({
  timeData,
  onClose,
  onRetry,
}: TimeMismatchModalProps) {
  const handleOpenSettings = async () => {
    try {
      const posApi = (window as any).posApi;
      if (posApi?.openDateTimeSettings) {
        await posApi.openDateTimeSettings();
      }
    } catch (e) {
      console.error("Failed to open date time settings:", e);
    }
  };

  const formatDiffText = (diffMinutes: number) => {
    if (diffMinutes < 60) return `${diffMinutes} minutes`;
    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    if (hours < 24) return `${hours} hr ${mins} min`;
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return `${days} day${days > 1 ? "s" : ""}, ${remHours} hr`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-red-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-600 to-rose-700 p-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2.5 rounded-xl backdrop-blur-md">
              <MdAccessTime size={28} className="text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold tracking-tight">
                System Date &amp; Time Mismatch
              </h3>
              <p className="text-xs text-red-100 mt-0.5">
                Login Blocked: Your system clock must match the server
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white hover:bg-white/10 p-1.5 rounded-lg transition-colors"
          >
            <MdClose size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Alert Message */}
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
            <MdErrorOutline size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 leading-relaxed font-medium">
              {timeData.message ||
                "Your laptop date and time are not synchronized with the Market99 server. To prevent invalid invoices and sync failures, login is blocked until your system clock is corrected."}
            </div>
          </div>

          {/* Comparison Cards */}
          <div className="grid grid-cols-2 gap-3.5">
            {/* Server Time */}
            <div className="border border-emerald-200 rounded-xl p-3.5 bg-emerald-50/50">
              <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Official Server Time
              </div>
              <div className="font-mono text-base font-bold text-emerald-950">
                {timeData.serverTime || "N/A"}
              </div>
              <div className="text-[11px] text-emerald-700 mt-1 font-medium">
                Timezone: {timeData.serverTimezone || "Asia/Kolkata"}
              </div>
            </div>

            {/* Laptop Time */}
            <div className="border border-rose-200 rounded-xl p-3.5 bg-rose-50/50">
              <div className="text-[11px] font-bold text-rose-800 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                Your Laptop Clock
              </div>
              <div className="font-mono text-base font-bold text-rose-950">
                {timeData.laptopTime || "N/A"}
              </div>
              <div className="text-[11px] text-rose-700 mt-1 font-medium">
                Timezone: {timeData.laptopTimezone}
              </div>
            </div>
          </div>

          {/* Difference Note */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex items-center justify-between text-xs text-slate-700">
            <span className="font-medium text-slate-500">Time Difference:</span>
            <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 font-mono">
              {formatDiffText(timeData.diffMinutes)} off
            </span>
          </div>

          {/* Instructions */}
          <div className="text-xs text-slate-500 space-y-1 bg-slate-50/80 p-3 rounded-lg border border-slate-100">
            <div className="font-semibold text-slate-700">How to fix this:</div>
            <div>1. Open Windows Date &amp; Time settings.</div>
            <div>2. Turn ON <strong className="text-slate-800">&ldquo;Set time automatically&rdquo;</strong>.</div>
            <div>3. Ensure Time Zone is set to <strong className="text-slate-800">(UTC+05:30) Chennai, Kolkata, Mumbai, New Delhi</strong>.</div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleOpenSettings}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
          >
            <MdSettings size={16} /> Open Time Settings
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onRetry) onRetry();
            }}
            className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            Close &amp; Try Again
          </button>
        </div>
      </div>
    </div>
  );
}
