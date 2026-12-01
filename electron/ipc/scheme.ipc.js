import { ipcMain } from "electron";
import {
  getSchemesSqlite,
  getSchemesCountSqlite,
  getSchemeAnalyticsSqlite,
} from "../repositories/scheme.sqlite.repo.js";
import { syncSchemesData } from "../services/sync.js";

ipcMain.handle("get-schemes", async () => {
  return getSchemesSqlite();
});

ipcMain.handle("get-schemes-count", async () => {
  return getSchemesCountSqlite();
});

ipcMain.handle("get-scheme-analytics", async () => {
  return getSchemeAnalyticsSqlite();
});

ipcMain.handle("sync-schemes", async (_, isManual = true) => {
  try {
    const res = await syncSchemesData(isManual);
    if (res && res.success === false) {
      let msg = "Failed to sync schemes";
      if (res.reason === "unlicensed") msg = "Application is not licensed";
      return { status: "error", message: msg };
    }
    return { status: "success", data: res };
  } catch (err) {
    console.error("Manual schemes sync error:", err);
    return { status: "error", message: err.message };
  }
});
