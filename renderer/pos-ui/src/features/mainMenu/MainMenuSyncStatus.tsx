import { UploadCloud, Box, Database, Tag, Store } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const BouncingDots = ({
  color = "bg-amber-600",
}: {
  color?: string;
}) => (
  <span className="inline-flex items-center gap-[2px] ml-1">
    <span
      className={`w-1 h-1 rounded-full ${color} animate-bounce`}
      style={{ animationDelay: "0ms" }}
    />
    <span
      className={`w-1 h-1 rounded-full ${color} animate-bounce`}
      style={{ animationDelay: "150ms" }}
    />
    <span
      className={`w-1 h-1 rounded-full ${color} animate-bounce`}
      style={{ animationDelay: "300ms" }}
    />
  </span>
);

interface SyncStatus {
  items: boolean;
  stock: boolean;
  schemes: boolean;
  branches: boolean;
}

interface MainMenuSyncStatusProps {
  pendingTxCount: number;
  syncStatus: SyncStatus;
}

const SyncItem = ({
  label,
  isSynced,
  Icon,
}: {
  label: string;
  isSynced: boolean;
  Icon: any;
}) => (
  <div className="flex items-center gap-2.5">
    <div
      className={`p-1.5 rounded-lg border ${
        isSynced
          ? "bg-emerald-50 border-emerald-200/80 text-emerald-600"
          : "bg-amber-50 border-amber-200/80 text-amber-600"
      }`}
    >
      <Icon size={15} />
    </div>
    <div className="leading-tight">
      <span className="font-bold text-xs sm:text-sm text-slate-800">{label}</span>
      <p
        className={`text-[11px] font-medium flex items-center ${
          isSynced ? "text-slate-500" : "text-amber-600 font-bold"
        }`}
      >
        {isSynced ? (
          "Synced Today"
        ) : (
          <>
            Sync Pending <BouncingDots color="bg-amber-600" />
          </>
        )}
      </p>
    </div>
  </div>
);

export default function MainMenuSyncStatus({
  pendingTxCount,
  syncStatus,
}: MainMenuSyncStatusProps) {
  const navigate = useNavigate();

  return (
    <div className="w-full max-w-6xl 2xl:max-w-[1500px] mb-3 sm:mb-4">
      <div className="bg-white/90 border border-slate-200/90 rounded-2xl p-2.5 sm:p-3.5 shadow-xs flex items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-x-5 gap-y-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div
              className={`p-1.5 rounded-lg border ${
                pendingTxCount > 0
                  ? "bg-rose-50 border-rose-200/80 text-rose-600 animate-pulse"
                  : "bg-emerald-50 border-emerald-200/80 text-emerald-600"
              }`}
            >
              <UploadCloud size={15} />
            </div>
            <div className="leading-tight">
              <span className="font-bold text-xs sm:text-sm text-slate-800">
                Pending Bills
              </span>
              <p
                className={`text-[11px] font-medium flex items-center ${
                  pendingTxCount > 0 ? "text-rose-600 font-bold" : "text-slate-500"
                }`}
              >
                {pendingTxCount > 0 ? (
                  <>
                    {pendingTxCount} to upload{" "}
                    <BouncingDots color="bg-rose-600" />
                  </>
                ) : (
                  "All Synced"
                )}
              </p>
            </div>
          </div>

          <div className="h-6 w-[1px] bg-slate-200/80 hidden sm:block" />

          <SyncItem label="Items" isSynced={syncStatus.items} Icon={Box} />
          <SyncItem label="Stock" isSynced={syncStatus.stock} Icon={Database} />
          <SyncItem label="Schemes" isSynced={syncStatus.schemes} Icon={Tag} />
          <SyncItem
            label="Branches"
            isSynced={syncStatus.branches}
            Icon={Store}
          />
        </div>

        <button
          onClick={() => navigate("/sync-dashboard")}
          className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-xs active:scale-95 flex-shrink-0 cursor-pointer"
        >
          Go to Sync
        </button>
      </div>
    </div>
  );
}
