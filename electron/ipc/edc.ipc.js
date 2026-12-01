import { ipcMain } from "electron";
import { syncEdcData } from "../services/sync.js";
import {
  getEdcConfigSqlite,
  getAllEdcConfigsSqlite,
  getEdcCountSqlite,
} from "../repositories/edc.sqlite.repo.js";

ipcMain.handle("sync-edc", async (_, branchCode, isManual = true) => {
  try {
    const res = await syncEdcData(branchCode, isManual);
    if (res && res.success === false) {
      let msg = "Failed to sync EDC configuration";
      if (res.reason === "unlicensed") msg = "Application is not licensed";
      if (res.reason === "no_branch_code") msg = "No branch code provided";
      return { status: "error", message: msg };
    }
    return { status: "success", data: res };
  } catch (err) {
    console.error("Manual EDC sync error:", err);
    return { status: "error", message: err.message };
  }
});

ipcMain.handle("get-edc-config", async (_, branchCode, terminalCode) => {
  return getEdcConfigSqlite(branchCode, terminalCode);
});

ipcMain.handle("get-all-edc-configs", async () => {
  return getAllEdcConfigsSqlite();
});

ipcMain.handle("get-edc-count", async (_, branchCode) => {
  return getEdcCountSqlite(branchCode);
});
