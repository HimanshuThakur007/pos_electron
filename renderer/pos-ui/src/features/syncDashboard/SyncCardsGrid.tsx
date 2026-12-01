import React from "react";
import { RefreshCcw } from "lucide-react";

interface SyncCardProps {
  title: string;
  icon: React.ElementType;
  date: string;
  color: string;
  total?: number;
  action: () => void;
  isSyncing: boolean;
  isDisabled?: boolean;
}

const COLOR_STYLES: Record<
  string,
  { bg: string; text: string; border: string; badgeBg: string }
> = {
  blue: {
    bg: "bg-blue-50/70",
    text: "text-blue-600",
    border: "border-blue-100",
    badgeBg: "bg-blue-100/70 text-blue-700",
  },
  emerald: {
    bg: "bg-emerald-50/70",
    text: "text-emerald-600",
    border: "border-emerald-100",
    badgeBg: "bg-emerald-100/70 text-emerald-700",
  },
  purple: {
    bg: "bg-purple-50/70",
    text: "text-purple-600",
    border: "border-purple-100",
    badgeBg: "bg-purple-100/70 text-purple-700",
  },
  amber: {
    bg: "bg-amber-50/70",
    text: "text-amber-600",
    border: "border-amber-100",
    badgeBg: "bg-amber-100/70 text-amber-700",
  },
  slate: {
    bg: "bg-slate-100/70",
    text: "text-slate-600",
    border: "border-slate-200",
    badgeBg: "bg-slate-200/70 text-slate-700",
  },
  indigo: {
    bg: "bg-indigo-50/70",
    text: "text-indigo-600",
    border: "border-indigo-100",
    badgeBg: "bg-indigo-100/70 text-indigo-700",
  },
};

function SyncCard({
  title,
  icon: Icon,
  date,
  color,
  total,
  action,
  isSyncing,
  isDisabled,
}: SyncCardProps) {
  const buttonDisabled = isSyncing || isDisabled;
  const style = COLOR_STYLES[color] || COLOR_STYLES.blue;

  return (
    <div className="group bg-white rounded-xl border border-slate-200/80 p-3 shadow-2xs hover:shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between gap-2.5 min-w-0">
      {/* Top Row: Icon, Title & Total Badge */}
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`p-1.5 rounded-lg ${style.bg} ${style.text} border ${style.border} shrink-0 group-hover:scale-105 transition-transform`}
          >
            <Icon size={16} />
          </div>
          <div className="min-w-0">
            <h6 className="font-bold text-[11px] text-slate-800 leading-tight truncate">
              {title}
            </h6>
            <div className="text-[9.5px] font-medium text-slate-400 truncate mt-0.5">
              Last: <span className="font-semibold text-slate-600">{date}</span>
            </div>
          </div>
        </div>

        {total !== undefined && (
          <span
            className={`shrink-0 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${style.badgeBg}`}
          >
            {total}
          </span>
        )}
      </div>

      {/* Bottom Row: Sync Action Button */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100/80">
        <span className="text-[9.5px] font-semibold text-slate-400 uppercase tracking-tight">
          Status
        </span>
        <button
          onClick={action}
          disabled={buttonDisabled}
          title={isDisabled ? "Sync disabled" : "Sync Now"}
          className={`h-7 px-2.5 rounded-lg text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
            buttonDisabled
              ? "bg-slate-100 text-slate-400 border border-slate-200/60"
              : "bg-slate-800 text-white hover:bg-slate-700 active:scale-[0.98] shadow-2xs"
          }`}
        >
          <RefreshCcw
            size={11}
            className={isSyncing ? "animate-spin text-blue-400" : ""}
          />
          <span>{isSyncing ? "Syncing..." : "Sync"}</span>
        </button>
      </div>
    </div>
  );
}

interface SyncCardsGridProps {
  syncActions: any[];
  isSyncing: string | null;
}

export default function SyncCardsGrid({
  syncActions,
  isSyncing,
}: SyncCardsGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 shrink-0">
      {syncActions.map((item) => (
        <SyncCard
          key={item.id}
          title={item.title}
          icon={item.icon}
          date={item.date}
          color={item.color}
          total={item.total}
          action={item.action}
          isSyncing={isSyncing === item.title}
          isDisabled={item.id === "stock" || item.disabled}
        />
      ))}
    </div>
  );
}
