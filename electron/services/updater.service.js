import electronUpdater from "electron-updater";
import { app, BrowserWindow } from "electron";

const log = console;
let isUpdaterInitialized = false;
let autoUpdaterInstance = null;

function getAutoUpdater() {
  if (!autoUpdaterInstance) {
    autoUpdaterInstance =
      electronUpdater.autoUpdater ||
      electronUpdater.default?.autoUpdater ||
      electronUpdater;
  }
  return autoUpdaterInstance;
}

function broadcastUpdateStatus(event, data = {}) {
  try {
    const windows = BrowserWindow.getAllWindows();
    windows.forEach((win) => {
      if (win && !win.isDestroyed()) {
        win.webContents.send("updater-status", { event, ...data });
      }
    });
  } catch (err) {
    log.error("Failed to broadcast updater status:", err.message);
  }
}

export function initAutoUpdater() {
  if (isUpdaterInitialized) return;
  isUpdaterInitialized = true;

  const autoUpdater = getAutoUpdater();
  if (!autoUpdater) {
    log.error("❌ [AutoUpdater] autoUpdater instance is null or undefined.");
    return;
  }

  // Set logger so internal electron-updater logs are output
  autoUpdater.logger = log;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  // Set fallback feed URL if not already configured via app-update.yml
  try {
    autoUpdater.setFeedURL({
      provider: "generic",
      url: "https://api.market99pos.com/pos-setup/",
    });
  } catch (err) {
    log.warn("⚠️ [AutoUpdater] Could not set feed URL:", err.message);
  }

  autoUpdater.on("checking-for-update", () => {
    log.info("🔄 [AutoUpdater] Checking for updates...");
    broadcastUpdateStatus("checking");
  });

  autoUpdater.on("update-available", (info) => {
    log.info("✨ [AutoUpdater] Update available:", info?.version || info);
    broadcastUpdateStatus("update-available", {
      version: info?.version,
      releaseNotes: info?.releaseNotes,
      releaseDate: info?.releaseDate,
    });
  });

  autoUpdater.on("update-not-available", (info) => {
    log.info("✅ [AutoUpdater] App is up to date:", info?.version || info);
    broadcastUpdateStatus("update-not-available", {
      version: info?.version || app.getVersion(),
    });
  });

  autoUpdater.on("error", (err) => {
    log.error("❌ [AutoUpdater] Error in auto-updater:", err?.message || err);
    broadcastUpdateStatus("error", { message: err?.message || String(err) });
  });

  autoUpdater.on("download-progress", (progressObj) => {
    log.info(
      `📥 [AutoUpdater] Speed: ${progressObj.bytesPerSecond} B/s - ${progressObj.percent?.toFixed(1)}%`,
    );
    broadcastUpdateStatus("download-progress", {
      percent: progressObj.percent,
      bytesPerSecond: progressObj.bytesPerSecond,
      transferred: progressObj.transferred,
      total: progressObj.total,
    });
  });

  autoUpdater.on("update-downloaded", (info) => {
    log.info(
      "🚀 [AutoUpdater] Update downloaded. Ready to install:",
      info?.version || info,
    );
    broadcastUpdateStatus("update-downloaded", {
      version: info?.version,
    });
  });

  // Only run automatic check in packaged mode or when explicit dev env flag set
  if (app.isPackaged || process.env.CHECK_UPDATES_DEV === "true") {
    checkForUpdatesManually();

    // Check for updates every 2 hours
    // const CHECK_INTERVAL = 2 * 60 * 60 * 1000;
    const CHECK_INTERVAL = 2 * 60 * 60 * 1000;
    setInterval(() => {
      checkForUpdatesManually();
    }, CHECK_INTERVAL);
  } else {
    log.info(
      "ℹ️ [AutoUpdater] Skipping automatic update check in development mode.",
    );
  }
}

export async function checkForUpdatesManually() {
  try {
    const autoUpdater = getAutoUpdater();
    if (!autoUpdater) {
      return { status: "error", message: "AutoUpdater not initialized" };
    }
    const checkResult = await autoUpdater.checkForUpdatesAndNotify();
    return {
      status: "success",
      updateAvailable: !!checkResult?.updateInfo,
      version: checkResult?.updateInfo?.version || null,
      releaseNotes: checkResult?.updateInfo?.releaseNotes || null,
    };
  } catch (err) {
    log.error("❌ [AutoUpdater] Manual check for updates failed:", err.message);
    return { status: "error", message: err.message };
  }
}

export function quitAndInstallUpdate() {
  try {
    const autoUpdater = getAutoUpdater();
    if (autoUpdater) {
      autoUpdater.quitAndInstall(false, true);
    }
  } catch (err) {
    log.error(
      "❌ [AutoUpdater] Failed to quit and install update:",
      err.message,
    );
  }
}
