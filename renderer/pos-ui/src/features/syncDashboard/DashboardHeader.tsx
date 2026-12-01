import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Clock3,
  MonitorSmartphone,
  Store,
  Calendar,
  Wifi,
  WifiOff,
  LogOut,
  Database,
  Home,
  Activity,
  Download,
} from "lucide-react";
import mLogo from "../../assets/images/M_LOGO.png";
import { useAuth } from "../../core/context/AuthContext";
import SystemHealthModal from "../../components/modals/SystemHealthModal";
import { useAutoUpdateNotifier } from "../../hooks/useAutoUpdateNotifier";

interface DashboardHeaderProps {
  onLogout?: () => void;
  onEndDayClick?: () => void;
  branchName?: string;
  branchCode?: string;
  userName?: string;
  finYear?: string;
  time?: Date;
  isServerOnline?: boolean;
  isNetworkOnline?: boolean;
}

export default function DashboardHeader({
  onLogout,
  onEndDayClick,
  branchName: propBranchName,
  branchCode: propBranchCode,
  userName: propUserName,
  finYear: propFinYear,
  time,
  isServerOnline: propIsServerOnline,
  isNetworkOnline: propIsNetworkOnline,
}: DashboardHeaderProps) {
  const [internalTime, setInternalTime] = useState(new Date());
  const [showHealthModal, setShowHealthModal] = useState(false);
  const { updateReady, updateVersion, installUpdate } = useAutoUpdateNotifier();
  const {
    isServerOnline: authServerOnline,
    isNetworkOnline: authNetworkOnline,
  } = useAuth();

  useEffect(() => {
    if (!time) {
      const timer = setInterval(() => setInternalTime(new Date()), 1000);
      return () => clearInterval(timer);
    }
  }, [time]);

  const displayTime = time instanceof Date ? time : internalTime;
  const navigate = useNavigate();

  const branchName =
    propBranchName || localStorage.getItem("branch_name") || "Rohini City Center";
  const branchCode =
    propBranchCode || localStorage.getItem("branch_code") || "5003";
  const terminalCode =
    localStorage.getItem("terminal_code") ||
    localStorage.getItem("ofline_terminal") ||
    "A";
  const userName =
    propUserName || localStorage.getItem("user_name") || "Cashier";
  const finYear =
    propFinYear ||
    localStorage.getItem("fin_year") ||
    localStorage.getItem("fy_code") ||
    "";

  const branchDisplayName =
    branchName && branchCode && !branchName.endsWith(`-${branchCode}`)
      ? `${branchName}-${branchCode}`
      : branchName || branchCode || "Rohini City Center-5003";

  const isServerOnline =
    propIsServerOnline !== undefined ? propIsServerOnline : authServerOnline;
  const isNetworkOnline =
    propIsNetworkOnline !== undefined ? propIsNetworkOnline : authNetworkOnline;

  return (
    <>
      {/* Background Update Ready Banner */}
      {updateReady && (
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white px-4 py-1.5 flex items-center justify-between text-xs font-bold shadow-md border-b border-emerald-500 z-50">
          <div className="flex items-center gap-2">
            <span className="text-sm">✨</span>
            <span>
              A new software update {updateVersion ? `(v${updateVersion})` : ""} has been downloaded in the background and is ready to install!
            </span>
          </div>
          <button
            type="button"
            onClick={installUpdate}
            className="px-3 py-1 bg-white text-emerald-900 font-black text-xs rounded-md hover:bg-emerald-50 active:scale-95 transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <Download size={13} />
            <span>Restart & Update Now</span>
          </button>
        </div>
      )}

      <header className="bg-[#0B1120] border-b border-slate-800 shadow-sm select-none w-full z-50 shrink-0">
        <div className="flex items-center justify-between px-4 py-2.5">
        {/* LEFT: Logo & Metadata */}
        <div className="flex items-center gap-4">
          {/* Logo */}
          <div
            className="flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity shrink-0"
            onClick={() => navigate("/")}
            title="Go to Dashboard"
          >
            <img
              src={mLogo}
              alt="Market99 Logo"
              className="h-8 w-auto object-contain"
            />
          </div>

          {/* End Day */}
          <button
            onClick={onEndDayClick}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-500 hover:bg-amber-500 hover:text-white transition-colors"
            title="End Day"
            type="button"
          >
            <Store size={14} />
            <span className="text-xs font-bold hidden sm:inline">
              End Day
            </span>
          </button>

          {/* Logout */}
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition-colors"
            title="Logout (F10)"
            type="button"
          >
            <LogOut size={14} />
            <span className="text-xs font-bold hidden sm:inline">Logout</span>
          </button>

          <div className="h-5 w-px bg-slate-700/50 hidden lg:block" />

          {/* Metadata */}
          <div className="hidden lg:flex items-center gap-4 text-xs font-medium text-slate-400">
            <div className="flex items-center gap-1.5" title="Branch & Code">
              <Store size={14} className="text-slate-500" />
              <span className="max-w-[220px] truncate text-slate-300 font-semibold">
                {branchDisplayName}
              </span>
            </div>
            <div className="flex items-center gap-1.5" title="Terminal">
              <MonitorSmartphone size={14} className="text-slate-500" />
              <span className="text-slate-300 font-semibold">Terminal: {terminalCode}</span>
            </div>
            <div
              className="flex items-center gap-1.5 bg-slate-800/50 px-2 py-1 rounded border border-slate-700/50"
              title="Cashier"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.4)]" />
              <span className="text-slate-200">{userName}</span>
            </div>
            {finYear && (
              <div className="flex items-center gap-1.5" title="Financial Year">
                <Calendar size={14} className="text-slate-500" />
                <span className="text-slate-300">{finYear}</span>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Controls & Time */}
        <div className="flex items-center gap-3 md:gap-4 shrink-0">
          {/* Page Indicator Badge */}
          <div
            className="hidden sm:flex items-center px-2.5 py-1 rounded-md bg-blue-500/10 border border-blue-500/20 text-blue-400 select-none cursor-default"
            title="Master Data / Sync Dashboard"
          >
            <Database size={12} className="mr-1.5 shrink-0" />
            <span className="text-[10px] font-bold uppercase tracking-wider">
              Sync Dashboard
            </span>
          </div>

          <div className="h-5 w-px bg-slate-700/50 hidden sm:block" />

          {/* Time */}
          <div className="hidden sm:flex items-center gap-2">
            <Clock3 size={14} className="text-slate-500" />
            <div className="flex flex-col justify-center text-right">
              <span className="text-xs font-bold text-slate-200 font-mono tracking-wide leading-none">
                {displayTime.toLocaleTimeString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })}
              </span>
              <span className="text-[9px] text-slate-200 uppercase font-bold mt-1 leading-none">
                {displayTime.toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
              </span>
            </div>
          </div>

          <div className="h-5 w-px bg-slate-700/50 hidden sm:block" />

          {/* System Health / Diagnostics */}
          <button
            type="button"
            onClick={() => setShowHealthModal(true)}
            className={`hidden sm:flex items-center justify-center w-7 h-7 rounded border transition-colors ${
              isServerOnline && isNetworkOnline
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/20"
                : "bg-amber-500/10 border-amber-500/20 text-amber-500 hover:bg-amber-500/20"
            }`}
            title="System Health Diagnostics"
          >
            <Activity size={14} strokeWidth={2.5} />
          </button>

          {/* Network Status */}
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 h-7 rounded border text-[10px] font-bold uppercase tracking-wider transition-colors ${
              isServerOnline
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                : isNetworkOnline
                  ? "bg-amber-500/10 border-amber-500/20 text-amber-500"
                  : "bg-rose-500/10 border-rose-500/20 text-rose-400"
            }`}
            title={
              isServerOnline
                ? "System is Online"
                : isNetworkOnline
                  ? "Server is Down"
                  : "System is Offline"
            }
          >
            {isServerOnline || isNetworkOnline ? (
              <Wifi size={13} strokeWidth={2.5} />
            ) : (
              <WifiOff size={13} strokeWidth={2.5} />
            )}
            <span>
              {isServerOnline
                ? "Online"
                : isNetworkOnline
                  ? "Server Down"
                  : "Offline"}
            </span>
          </div>

          {/* Home Button (only Home icon & ESC badge, right after Online badge) */}
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 px-2 h-7 rounded bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            title="Go to Main Menu (ESC)"
            type="button"
          >
            <Home size={14} />
            <kbd className="px-1 py-0.5 text-[9px] font-mono font-bold text-slate-400 bg-slate-900/80 border border-slate-700 rounded">
              ESC
            </kbd>
          </button>
        </div>
      </div>

      {/* Sub-header Bar for Small Screens */}
      <div className="lg:hidden flex items-center justify-between px-4 py-1.5 bg-[#080d19] border-t border-slate-800/80">
        <div className="flex items-center gap-4 text-xs font-medium text-slate-400 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0" title="Branch & Code">
            <Store size={12} className="text-slate-500" />
            <span className="text-slate-300 font-semibold">{branchDisplayName}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0" title="Terminal">
            <MonitorSmartphone size={12} className="text-slate-500" />
            <span className="text-slate-300 font-semibold">Terminal: {terminalCode}</span>
          </div>
          <div
            className="flex items-center gap-1.5 shrink-0 bg-slate-800/50 px-2 py-0.5 rounded border border-slate-700/50"
            title="Cashier"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.4)]" />
            <span className="text-slate-200">{userName}</span>
          </div>
        </div>

        <div className="sm:hidden flex items-center gap-1.5 shrink-0 text-xs font-mono font-bold text-slate-300">
          {displayTime.toLocaleTimeString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })}
        </div>
      </div>

      <SystemHealthModal
        isOpen={showHealthModal}
        onClose={() => setShowHealthModal(false)}
        isServerOnline={isServerOnline}
        isNetworkOnline={isNetworkOnline}
      />
    </header>
    </>
  );
}
