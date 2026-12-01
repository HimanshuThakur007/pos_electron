import { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain } from "electron";
import path from "path";
import { fileURLToPath } from "url";

const log = console;

process.on("uncaughtException", (error) => {
  log.error("<<<<< UNCAUGHT EXCEPTION >>>>>", error);
});
process.on("unhandledRejection", (reason, promise) => {
  log.error("<<<<< UNHANDLED REJECTION >>>>>", promise, reason);
});

import { registerIpcHandlers } from "./ipc/index.js";

import {
  checkConnection as checkSqliteConnection,
  db,
} from "./database/sqlite.js";
import {
  syncStockData,
  syncItemsData,
  syncSchemesData,
  syncBranchesData,
  syncOtpData,
  syncEdcData,
} from "./services/sync.js";
import { startBackgroundSync } from "./services/backgroundSync.js";
import { startInvoiceSync } from "./services/invoiceSync.js";
import { startShiftSync } from "./services/shiftSync.js";
import { startHourlySummarySync } from "./services/hourlySummarySync.js";
import { startLocalApiServer } from "./services/localApiServer.js";
import {
  initSessionTable,
  getLoginSession,
  clearLoginSession,
} from "./repositories/session.sqlite.repo.js";
import { initRememberedUsersTable } from "./repositories/remembered_users.sqlite.repo.js";
import { initUsersCacheTable } from "./repositories/user.sqlite.repo.js";
import { initCartDeleteLogTable } from "./repositories/cart_delete_log.sqlite.repo.js";
import { initSettingsTable } from "./repositories/settings.sqlite.repo.js";
import { getActiveTerminalSessionSqlite } from "./repositories/terminal_session.sqlite.repo.js";
import { powerManager } from "./services/power.service.js";
import { runDatabaseCleanup } from "./services/cleanup.service.js";
import { initAutoUpdater } from "./services/updater.service.js";

// Register all 21 Domain IPC handlers
registerIpcHandlers();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;
let tray = null;
let isQuitting = false;

app.setName("M99 POS");
app.disableHardwareAcceleration();

// Disable spell checker at the Chromium level to completely bypass macOS NSSpellServer
app.commandLine.appendSwitch("disable-spell-checking");
app.commandLine.appendSwitch("disable-features", "SpellcheckService");

// ⚠️ Ignore SSL errors in development to fix net_error -202 (ERR_CERT_AUTHORITY_INVALID)
if (!app.isPackaged) {
  app.commandLine.appendSwitch("ignore-certificate-errors");
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (!mainWindow.isVisible()) mainWindow.show();
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function createWindow() {
  const iconPath = path.join(__dirname, "logo1.png");
  const appIcon = nativeImage.createFromPath(iconPath);
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    title: "M99 POS",
    icon: appIcon,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
    },
  });

  mainWindow.webContents.session.setSpellCheckerEnabled(false);

  mainWindow.on("page-title-updated", (e) => e.preventDefault());
  if (process.platform === "darwin") app.dock.setIcon(appIcon);

  if (!app.isPackaged) {
    const loadDevUrl = () => {
      mainWindow
        .loadURL("http://localhost:5173")
        .catch(() => setTimeout(loadDevUrl, 1000));
    };
    loadDevUrl();
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(
      path.join(__dirname, "../renderer/pos-ui/dist/index.html"),
    );
  }

  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    { label: "Open POS", click: () => mainWindow.show() },
    { label: `Power: ${powerManager.mode}`, enabled: false },
    {
      label: powerManager.userEnabled
        ? "Disable Power Protection"
        : "Enable Power Protection",
      click: () => powerManager.toggle(),
    },
    { label: "Billing ON", click: () => powerManager.setBilling(true) },
    { label: "Billing OFF", click: () => powerManager.setBilling(false) },
    { label: "Sync ON", click: () => powerManager.setSync(true) },
    { label: "Sync OFF", click: () => powerManager.setSync(false) },
    { type: "separator" },
    {
      label: "Quit",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
  tray.setToolTip(`M99 POS - ${powerManager.mode}`);
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, "logo1.png"));
  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  createTrayMenu();
  powerManager.onModeChange = createTrayMenu;
  tray.on("double-click", () => mainWindow.show());
}

app.whenReady().then(async () => {
  app.setAppUserModelId("com.m99.pos");
  powerManager.init();

  if (app.isPackaged) {
    app.setLoginItemSettings({ openAtLogin: true, path: app.getPath("exe") });
  }

  try {
    await checkSqliteConnection();
    initSessionTable();
    initRememberedUsersTable();
    initUsersCacheTable();
    initCartDeleteLogTable();
    initSettingsTable();

    // If packaged, clear any existing session to force a fresh login.
    if (app.isPackaged) {
      log.info("📦 App is packaged, clearing session to force login.");
      clearLoginSession();
    }
  } catch (err) {
    log.error("SQLite init failed", err);
    app.quit();
    return;
  }

  // Auto-delete transactional/log records older than 7 days
  runDatabaseCleanup();
  setInterval(runDatabaseCleanup, 24 * 60 * 60 * 1000);

  const session = getLoginSession() || {};
  const branchCode = session.branch_code || "";
  const terminalCode = session.terminal_code || "A";

  powerManager.setSync(true);

  if (branchCode) {
    const activeSession = getActiveTerminalSessionSqlite(
      branchCode,
      terminalCode,
    );
    if (!activeSession) {
      syncStockData(branchCode).catch(log.error);
      syncItemsData().catch(log.error);
      syncSchemesData().catch(log.error);
      syncBranchesData().catch(log.error);
      syncOtpData().catch(log.error);
      syncEdcData(branchCode).catch(log.error);
    } else {
      log.info(
        "Active session found. Skipping background auto-sync on startup.",
      );
      syncOtpData().catch(log.error);
      syncEdcData(branchCode).catch(log.error);
    }
  } else {
    syncItemsData().catch(log.error);
    syncSchemesData().catch(log.error);
    syncBranchesData().catch(log.error);
    syncOtpData().catch(log.error);
    syncEdcData().catch(log.error);
  }

  // Always start background services so they can automatically resume and poll when online
  if (session.fy_code) {
    startBackgroundSync(session.fy_code);
    startInvoiceSync(session.fy_code);
    startHourlySummarySync(session.fy_code);
  } else {
    startHourlySummarySync();
  }
  startShiftSync();
  startLocalApiServer(9090);

  // Periodically check OTP sync status every 1 hour (retries if unsynced for current month)
  setInterval(() => {
    syncOtpData().catch((err) => log.error("Hourly OTP sync error:", err));
  }, 60 * 60 * 1000);

  initAutoUpdater();

  createWindow();
  createTray();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
app.on("window-all-closed", () => {});
app.on("before-quit", () => {
  isQuitting = true;
});
