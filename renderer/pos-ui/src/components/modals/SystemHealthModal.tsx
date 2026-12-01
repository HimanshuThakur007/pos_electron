import { useState, useEffect } from "react";
import {
  Activity,
  Database,
  Wifi,
  Server,
  RefreshCw,
  X,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  HardDrive,
  Download,
  ArrowUpCircle,
} from "lucide-react";


interface SystemHealthModalProps {
  isOpen: boolean;
  onClose: () => void;
  isServerOnline?: boolean;
  isNetworkOnline?: boolean;
}

export default function SystemHealthModal({
  isOpen,
  onClose,
  isServerOnline,
  isNetworkOnline,
}: SystemHealthModalProps) {
  const [dbStatus, setDbStatus] = useState<
    "checking" | "ok" | "error" | "warning"
  >("checking");
  const [pendingSyncs, setPendingSyncs] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [uptime, setUptime] = useState<string>("Calculating...");
  const [storageDetails, setStorageDetails] = useState<string>("Checking...");
  const [dbSize, setDbSize] = useState<string>("Checking...");
  const [appVersion, setAppVersion] = useState<string>("1.0.37");

  // Auto Updater State
  const [updateStatus, setUpdateStatus] = useState<
    "idle" | "checking" | "available" | "downloading" | "downloaded" | "up-to-date" | "error"
  >("idle");
  const [updateMsg, setUpdateMsg] = useState<string>("Auto Update active");
  const [updateProgress, setUpdateProgress] = useState<number>(0);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState<boolean>(false);

  useEffect(() => {
    if ((window as any).posApi?.getAppVersion) {
      (window as any).posApi
        .getAppVersion()
        .then((ver: string) => {
          if (ver) setAppVersion(ver);
        })
        .catch(() => {});
    }

    if ((window as any).posApi?.onUpdateStatus) {
      const cleanup = (window as any).posApi.onUpdateStatus((payload: any) => {
        if (!payload) return;
        console.log("📢 [AutoUpdater Event]:", payload);
        const { event, version, percent, message } = payload;
        if (event === "checking") {
          setUpdateStatus("checking");
          setUpdateMsg("Checking for updates...");
        } else if (event === "update-available") {
          setUpdateStatus("available");
          setUpdateMsg(`Version ${version || "new"} available. Downloading...`);
        } else if (event === "update-not-available") {
          setUpdateStatus("up-to-date");
          setUpdateMsg(`App is up to date (v${version || appVersion})`);
        } else if (event === "download-progress") {
          setUpdateStatus("downloading");
          if (percent !== undefined) setUpdateProgress(Math.round(percent));
          setUpdateMsg(`Downloading update: ${percent ? Math.round(percent) : 0}%`);
        } else if (event === "update-downloaded") {
          setUpdateStatus("downloaded");
          setUpdateMsg(`Version ${version || "new"} ready to install!`);
        } else if (event === "error") {
          setUpdateStatus("error");
          setUpdateMsg(message || "Update check failed");
        }
      });
      return cleanup;
    }
  }, [appVersion]);

  const handleManualCheckUpdate = async () => {
    setIsCheckingUpdate(true);
    setUpdateStatus("checking");
    setUpdateMsg("Checking server for updates...");
    try {
      if ((window as any).posApi?.checkForUpdates) {
        const res = await (window as any).posApi.checkForUpdates();
        console.log("🔍 [AutoUpdater Check Result]:", res);
        if (res?.status === "success") {
          if (res.updateAvailable) {
            setUpdateStatus("available");
            setUpdateMsg(`Version ${res.version || ""} available!`);
          } else {
            setUpdateStatus("up-to-date");
            setUpdateMsg(`Current version v${appVersion} is up to date`);
          }
        } else {
          setUpdateStatus("error");
          setUpdateMsg(res?.message || "Could not check updates");
        }
      } else {
        setUpdateMsg("Update service unavailable in browser");
      }
    } catch (err: any) {
      console.error("❌ [AutoUpdater Check Error]:", err);
      setUpdateStatus("error");
      setUpdateMsg(err.message || "Failed to check updates");
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const handleInstallUpdate = () => {
    if ((window as any).posApi?.installUpdate) {
      (window as any).posApi.installUpdate();
    }
  };

  const checkHealth = async () => {
    setIsRefreshing(true);
    setDbStatus("checking");

    let currentDbStatus: "checking" | "ok" | "error" | "warning" = "checking";

    try {
      if (window.posApi && window.posApi.getPendingSyncCount) {
        const fyCode = localStorage.getItem("fy_code") || "";
        const count = await window.posApi.getPendingSyncCount(fyCode);
        setPendingSyncs(count);
        currentDbStatus = "ok";
      } else {
        setPendingSyncs(0);
        currentDbStatus = "ok";
      }
    } catch (e) {
      console.error("Health check DB failed", e);
      currentDbStatus = "error";
    }

    // Format Storage & Uptime
    try {
      if (window.posApi && (window as any).posApi.getDbSize) {
        const sizeBytes = await (window as any).posApi.getDbSize();
        const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(1);
        setDbSize(`${sizeMB} MB`);

        if (sizeBytes > 500 * 1024 * 1024) {
          currentDbStatus = "warning";
        }
      } else {
        setDbSize("N/A (Web)");
      }
    } catch (e) {
      setDbSize("Error");
    }

    setDbStatus(currentDbStatus);

    if (navigator.storage && navigator.storage.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        const usedMB = (
          (estimate.usage || 0) /
          (1024 * 1024)
        ).toFixed(0);
        const quotaMB = (
          (estimate.quota || 0) /
          (1024 * 1024)
        ).toFixed(0);
        setStorageDetails(`${usedMB}MB / ${quotaMB}MB`);
      } catch (e) {
        setStorageDetails("Available");
      }
    } else {
      setStorageDetails("Available");
    }

    // Calculate app uptime
    const appStartTime = (window as any).__APP_START_TIME__ || Date.now();
    const diffSec = Math.floor((Date.now() - appStartTime) / 1000);
    const mins = Math.floor(diffSec / 60);
    const hrs = Math.floor(mins / 60);
    if (hrs > 0) {
      setUptime(`${hrs}h ${mins % 60}m`);
    } else {
      setUptime(`${mins} mins`);
    }

    setLastChecked(new Date());
    setIsRefreshing(false);
  };

  useEffect(() => {
    if (isOpen) {
      checkHealth();
      const interval = setInterval(checkHealth, 30000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const HealthCard = ({
    title,
    status,
    icon: Icon,
    detail,
  }: {
    title: string;
    status: "ok" | "error" | "warning" | "checking";
    icon: any;
    detail: string | number;
  }) => (
    <div className="flex items-center p-4 bg-slate-50 border border-slate-200 rounded-xl">
      <div
        className={`p-3 rounded-full mr-4 ${
          status === "ok"
            ? "bg-emerald-100 text-emerald-600"
            : status === "error"
              ? "bg-rose-100 text-rose-600"
              : status === "warning"
                ? "bg-amber-100 text-amber-600"
                : "bg-blue-100 text-blue-600"
        }`}
      >
        <Icon size={24} />
      </div>
      <div className="flex-1">
        <div className="text-sm font-bold text-slate-700">{title}</div>
        <div className="text-xs font-medium text-slate-500 mt-0.5">
          {detail}
        </div>
      </div>
      <div>
        {status === "ok" && (
          <CheckCircle2 className="text-emerald-500" size={20} />
        )}
        {status === "error" && (
          <AlertCircle className="text-rose-500" size={20} />
        )}
        {status === "warning" && (
          <AlertCircle className="text-amber-500" size={20} />
        )}
        {status === "checking" && (
          <RefreshCw className="text-blue-500 animate-spin" size={20} />
        )}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/60 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2 text-slate-800 font-bold text-lg">
            <Activity className="text-blue-600" />
            System Diagnostics
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <HealthCard
            title="Internet Connection"
            icon={Wifi}
            status={isNetworkOnline ? "ok" : "error"}
            detail={
              isNetworkOnline ? "Connected to Network" : "No Internet Access"
            }
          />
          <HealthCard
            title="API Server Reachability"
            icon={Server}
            status={
              isServerOnline ? "ok" : isNetworkOnline ? "warning" : "error"
            }
            detail={
              isServerOnline ? "Server is responding" : "Server unreachable"
            }
          />
          <HealthCard
            title="Local Database"
            icon={Database}
            status={dbStatus}
            detail={
              dbStatus === "ok"
                ? `SQLite operational | Size: ${dbSize}`
                : dbStatus === "warning"
                  ? `High storage usage | Size: ${dbSize}`
                  : dbStatus === "checking"
                    ? "Verifying..."
                    : "Database Error"
            }
          />
          <HealthCard
            title="Sync Queue"
            icon={RefreshCw}
            status={
              pendingSyncs === 0
                ? "ok"
                : pendingSyncs === null
                  ? "checking"
                  : "warning"
            }
            detail={
              pendingSyncs === null
                ? "Calculating..."
                : `${pendingSyncs} transaction(s) pending`
            }
          />
          <HealthCard
            title="Auto Update Service"
            icon={ArrowUpCircle}
            status={
              updateStatus === "up-to-date" || updateStatus === "idle"
                ? "ok"
                : updateStatus === "downloaded" || updateStatus === "available" || updateStatus === "downloading"
                  ? "warning"
                  : updateStatus === "checking"
                    ? "checking"
                    : "error"
            }
            detail={updateStatus === "downloading" ? `${updateMsg} (${updateProgress}%)` : updateMsg}
          />
          <HealthCard
            title="Uptime & Storage"
            icon={HardDrive}
            status="ok"
            detail={`Uptime: ${uptime} | Storage: ${storageDetails}`}
          />
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
          <div className="flex flex-col">
            <span className="text-xs font-medium text-slate-500">
              Terminal: {localStorage.getItem("terminal_code") || "A"} • v{appVersion}
            </span>
            {lastChecked && (
              <span className="text-[10px] text-slate-400 mt-0.5">
                Last checked: {lastChecked.toLocaleTimeString()} (Auto-updating)
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {updateStatus === "downloaded" ? (
              <button
                onClick={handleInstallUpdate}
                className="flex items-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm rounded-lg text-sm font-bold transition-colors"
                title="Restart POS to apply update"
              >
                <Download size={14} /> Restart & Install Update
              </button>
            ) : (
              <button
                onClick={handleManualCheckUpdate}
                disabled={isCheckingUpdate}
                className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 shadow-sm rounded-lg text-sm font-bold transition-colors disabled:opacity-50"
                title="Check for software updates"
              >
                <ArrowUpCircle
                  size={14}
                  className={isCheckingUpdate ? "animate-spin" : ""}
                />{" "}
                Check Updates
              </button>
            )}
            <button
              onClick={() => window.location.reload()}
              className="flex items-center gap-2 px-3 py-2 bg-slate-200 border border-slate-300 shadow-sm rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-300 transition-colors"
              title="Soft Reload UI"
            >
              <RotateCcw size={14} /> Reload
            </button>
            <button
              onClick={checkHealth}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 shadow-sm rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={isRefreshing ? "animate-spin" : ""}
              />{" "}
              Refresh
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
