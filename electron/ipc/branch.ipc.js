import { ipcMain } from "electron";
import {
  getBranchesSqlite,
  getBranchesCountSqlite,
  getBranchByCodeSqlite,
} from "../repositories/branch.sqlite.repo.js";
import { syncBranchesData } from "../services/sync.js";

ipcMain.handle("get-branches", async () => {
  return getBranchesSqlite();
});

ipcMain.handle("get-branches-count", async () => {
  return getBranchesCountSqlite();
});

ipcMain.handle("get-branch-by-code", async (_, branchCode) => {
  return getBranchByCodeSqlite(branchCode);
});

ipcMain.handle("sync-branches", async (_, isManual = true) => {
  try {
    const res = await syncBranchesData(isManual);
    if (res && res.success === false) {
      let msg = "Failed to sync branches";
      if (res.reason === "unlicensed") msg = "Application is not licensed";
      return { status: "error", message: msg };
    }
    return { status: "success", data: res };
  } catch (err) {
    console.error("Manual branches sync error:", err);
    return { status: "error", message: err.message };
  }
});
