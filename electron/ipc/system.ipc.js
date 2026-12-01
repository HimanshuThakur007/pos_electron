import { app, ipcMain, shell } from "electron";
import { checkConnection as checkSqliteConnection } from "../database/sqlite.js";
import { isServerOnline } from "../utils/network.js";
import {
  getLastSyncLogSqlite,
  clearStockSqlite,
  clearSyncLogsSqlite,
  getStockCountSqlite,
} from "../repositories/stock.sqlite.repo.js";
import { getItemCountSqlite } from "../repositories/item.sqlite.repo.js";
import { getBranchesCountSqlite } from "../repositories/branch.sqlite.repo.js";
import { getSchemesCountSqlite } from "../repositories/scheme.sqlite.repo.js";
import { clearTransactionsSqlite } from "../repositories/transaction.sqlite.repo.js";
import { clearInvoicesSqlite } from "../repositories/invoice.sqlite.repo.js";
import { triggerSync } from "../services/backgroundSync.js";
import { clearTerminalSessionsSqlite } from "../repositories/terminal_session.sqlite.repo.js";
import { checkForUpdatesManually, quitAndInstallUpdate } from "../services/updater.service.js";

ipcMain.handle("check-db-connection", async (_, branchCode) => {
  const mysql = false;
  const sqlite = await checkSqliteConnection();
  const lastSync = getLastSyncLogSqlite();
  const itemCount = getItemCountSqlite();
  const stockCount = getStockCountSqlite(branchCode);
  const branchCount = getBranchesCountSqlite();
  const schemeCount = getSchemesCountSqlite();
  // Return status of both to let UI decide what to show
  return {
    mysql,
    sqlite,
    lastSync,
    itemCount,
    stockCount,
    branchCount,
    schemeCount,
  };
});

ipcMain.handle("check-server-online", async () => {
  return await isServerOnline();
});

ipcMain.handle("reset-database", async (_, fy_code) => {
  try {
    clearStockSqlite();
    clearTransactionsSqlite(fy_code);
    clearInvoicesSqlite();
    clearSyncLogsSqlite();
    clearTerminalSessionsSqlite();
    return { status: "success" };
  } catch (err) {
    return { status: "error", message: err.message };
  }
});

ipcMain.handle("get-app-version", () => {
  return app.getVersion();
});

ipcMain.handle("check-for-updates", async () => {
  return await checkForUpdatesManually();
});

ipcMain.handle("install-update", () => {
  quitAndInstallUpdate();
  return { status: "success" };
});

ipcMain.handle("open-date-time-settings", async () => {
  try {
    if (process.platform === "win32") {
      shell.openExternal("ms-settings:dateandtime");
    } else if (process.platform === "darwin") {
      shell.openExternal("x-apple.systempreferences:com.apple.preference.datetime");
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});


