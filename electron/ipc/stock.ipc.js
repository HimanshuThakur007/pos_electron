import { ipcMain } from "electron";
import {
  getStockByLogicUserCodeSqlite,
  getAllStockSqlite,
  getStockCountSqlite,
} from "../repositories/stock.sqlite.repo.js";
import { syncStockData } from "../services/sync.js";

ipcMain.handle("get-stock-by-code", async (_, logicUserCode) => {
  // Use SQLite for search (Offline-first)
  return getStockByLogicUserCodeSqlite(logicUserCode);
});

ipcMain.handle("get-all-stock", async () => {
  try {
    return getAllStockSqlite();
  } catch (err) {
    console.error("Failed to get all stock:", err);
    return [];
  }
});

ipcMain.handle("get-stock-count", async (_, branchCode) => {
  return getStockCountSqlite(branchCode);
});

ipcMain.handle("sync-stock", async (event, branchCode, isManual = true) => {
  console.log("branchCode", branchCode);
  // if (typeof branchCode !== 'string') {
  //   console.error("Invalid branchCode provided");
  //   return { status: "error", message: "Invalid branchCode provided" };
  // }

  try {
    const res = await syncStockData(branchCode, isManual);
    if (res && res.success === false) {
      let msg = "Failed to sync stock";
      if (res.reason === "unlicensed") msg = "Application is not licensed";
      if (res.reason === "no_branch_code") msg = "No branch code provided";
      if (res.reason === "previous_day_end_pending")
        msg = "Previous day end is pending for this branch";
      return { status: "error", message: msg };
    }
    return { status: "success", data: res };
  } catch (err) {
    console.error("Manual sync error:", err);
    return { status: "error", message: err.message };
  }
});
