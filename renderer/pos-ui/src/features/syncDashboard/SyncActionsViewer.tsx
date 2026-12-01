import React from "react";
import {
  RefreshCcw,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Server,
} from "lucide-react";

interface SyncActionItem {
  id: string;
  title: string;
  icon: React.ElementType;
  date: string;
  color: string;
  total?: number;
  action: () => void;
  disabled?: boolean;
}

interface SyncActionsViewerProps {
  syncActions: SyncActionItem[];
  isSyncing: string | null;
}

const COLOR_STYLES: Record<
  string,
  {
    bg: string;
    text: string;
    border: string;
    badgeBg: string;
    accentBg: string;
    hoverBorder: string;
  }
> = {
  blue: {
    bg: "bg-blue-50/70",
    text: "text-blue-600",
    border: "border-blue-200/60",
    badgeBg: "bg-blue-100/80 text-blue-700",
    accentBg: "bg-blue-600",
    hoverBorder: "hover:border-blue-300",
  },
  emerald: {
    bg: "bg-emerald-50/70",
    text: "text-emerald-600",
    border: "border-emerald-200/60",
    badgeBg: "bg-emerald-100/80 text-emerald-700",
    accentBg: "bg-emerald-600",
    hoverBorder: "hover:border-emerald-300",
  },
  purple: {
    bg: "bg-purple-50/70",
    text: "text-purple-600",
    border: "border-purple-200/60",
    badgeBg: "bg-purple-100/80 text-purple-700",
    accentBg: "bg-purple-600",
    hoverBorder: "hover:border-purple-300",
  },
  amber: {
    bg: "bg-amber-50/70",
    text: "text-amber-600",
    border: "border-amber-200/60",
    badgeBg: "bg-amber-100/80 text-amber-700",
    accentBg: "bg-amber-600",
    hoverBorder: "hover:border-amber-300",
  },
  rose: {
    bg: "bg-rose-50/70",
    text: "text-rose-600",
    border: "border-rose-200/60",
    badgeBg: "bg-rose-100/80 text-rose-700",
    accentBg: "bg-rose-600",
    hoverBorder: "hover:border-rose-300",
  },
  indigo: {
    bg: "bg-indigo-50/70",
    text: "text-indigo-600",
    border: "border-indigo-200/60",
    badgeBg: "bg-indigo-100/80 text-indigo-700",
    accentBg: "bg-indigo-600",
    hoverBorder: "hover:border-indigo-300",
  },
};

const CARD_DESCRIPTIONS: Record<string, string> = {
  items: "Master product catalog, SKU details, barcodes and HSN mappings.",
  stock: "Branch inventory balances, lot MRPs and available warehouse quantities.",
  schemes: "Promotional discount rules, combo offers and customer schemes.",
  branches: "Store location master, register details and store configurations.",
  otps: "Offline authorization OTP security tokens and supervisor keys.",
  edc: "EDC payment gateway terminal parameters and card machine configurations.",
};

export default function SyncActionsViewer({
  syncActions,
  isSyncing,
}: SyncActionsViewerProps) {
  const branchName = localStorage.getItem("branch_name") || "Rohini City Center";
  const branchCode = localStorage.getItem("branch_code") || "5003";


  const branchDisplayName =
    branchName && branchCode && !branchName.endsWith(`-${branchCode}`)
      ? `${branchName}-${branchCode}`
      : branchName || branchCode || "Rohini City Center-5003";

  const totalSynced = syncActions.filter((a) => a.date !== "Never").length;
  const isAnySyncing = Boolean(isSyncing);

  return (
    <div className="h-full flex flex-col overflow-y-auto p-4 space-y-4 bg-slate-50/50">
      {/* ENTERPRISE OVERVIEW HEADER BANNER */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-blue-600 text-white rounded-xl shadow-xs shadow-blue-500/20">
            <Server size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-800 tracking-tight">
                Master Data Sync Control Center
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Connected
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Execute manual synchronization for core POS master databases and server configurations.
            </p>
          </div>
        </div>

        {/* METRICS QUICK STRIP */}
        <div className="flex items-center gap-3 self-stretch md:self-auto justify-between border-t md:border-t-0 border-slate-100 pt-3 md:pt-0">
          <div className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/70 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Branch
            </div>
            <div className="text-xs font-bold text-slate-700 font-mono mt-0.5">
              {branchDisplayName}
            </div>
          </div>

          <div className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/70 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Synced Modules
            </div>
            <div className="text-xs font-bold text-slate-800 mt-0.5">
              <span className="text-blue-600">{totalSynced}</span> / {syncActions.length}
            </div>
          </div>
        </div>
      </div>

      {/* 6 SYNC CARDS ENTERPRISE GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {syncActions.map((item) => {
          const style = COLOR_STYLES[item.color] || COLOR_STYLES.blue;
          const Icon = item.icon;
          const isThisSyncing = isSyncing === item.title;
          const isDisabled = item.id === "stock" || item.disabled;
          const description =
            CARD_DESCRIPTIONS[item.id] || "Master database synchronization module.";

          return (
            <div
              key={item.id}
              className={`group bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:shadow-md ${style.hoverBorder} transition-all duration-200 flex flex-col justify-between space-y-3.5`}
            >
              {/* TOP HEADER & ICON */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-2.5 rounded-xl ${style.bg} ${style.text} border ${style.border} shrink-0 group-hover:scale-105 transition-transform duration-200`}
                  >
                    <Icon size={20} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-800 leading-snug truncate">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium mt-0.5">
                      <Clock size={12} className="text-slate-400 shrink-0" />
                      <span className="truncate">
                        Last:{" "}
                        <strong className="text-slate-700 font-semibold">
                          {item.date}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                {item.total !== undefined && (
                  <span
                    className={`shrink-0 text-xs font-mono font-bold px-2 py-0.5 rounded-lg ${style.badgeBg} border border-transparent shadow-2xs`}
                    title="Total master records count"
                  >
                    {item.total.toLocaleString()}
                  </span>
                )}
              </div>

              {/* DESCRIPTION */}
              <p className="text-[11.5px] text-slate-500 leading-relaxed font-normal min-h-[34px] line-clamp-2">
                {description}
              </p>

              {/* ACTION FOOTER */}
              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {isDisabled ? (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
                      <AlertCircle size={13} className="text-slate-400" />
                      Auto-Managed
                    </span>
                  ) : isThisSyncing ? (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-blue-600 uppercase tracking-wider">
                      <RefreshCcw size={13} className="animate-spin text-blue-600" />
                      Syncing...
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-600 uppercase tracking-wider">
                      <CheckCircle2 size={13} className="text-emerald-500" />
                      Ready
                    </span>
                  )}
                </div>

                <button
                  onClick={item.action}
                  disabled={isAnySyncing || isDisabled}
                  title={isDisabled ? "Manual sync disabled for this item" : `Sync ${item.title} Now`}
                  className={`h-8 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-150 cursor-pointer ${
                    isAnySyncing || isDisabled
                      ? "bg-slate-100 text-slate-400 border border-slate-200/60 cursor-not-allowed"
                      : `${style.accentBg} text-white hover:opacity-95 active:scale-[0.98] shadow-2xs shadow-blue-500/10`
                  }`}
                >
                  <RefreshCcw
                    size={13}
                    className={isThisSyncing ? "animate-spin text-white" : ""}
                  />
                  <span>{isThisSyncing ? "Syncing..." : "Sync Now"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* SYSTEM ARCHITECTURE / HELP FOOTER NOTE */}
      <div className="mt-auto bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-2xs flex items-start gap-3 text-xs text-slate-500">
        <ShieldCheck size={18} className="text-blue-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-bold text-slate-700">Enterprise Sync Architecture:</span>
          <p className="text-[11px] text-slate-500 leading-snug">
            Manual sync triggers fetch live data directly from the central API server into the local SQLite database. Transaction and invoice series syncing continue automatically in the background.
          </p>
        </div>
      </div>
    </div>
  );
}
