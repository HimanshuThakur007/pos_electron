import { ipcMain } from "electron";
import { syncItemsData } from "../services/sync.js";
import {
  getItemByCodeSqlite,
  getAllItemsSqlite,
  getItemCountSqlite,
  getItemAnalyticsSqlite,
} from "../repositories/item.sqlite.repo.js";

ipcMain.handle("get-item", async (_, code) => {
  return getItemByCodeSqlite(code);
});

ipcMain.handle("get-all-items", async () => {
  return getAllItemsSqlite();
});

ipcMain.handle("get-items-count", async () => {
  return getItemCountSqlite();
});

ipcMain.handle("get-item-analytics", async () => {
  return getItemAnalyticsSqlite();
});

ipcMain.handle("sync-items", async (_, isManual = true) => {
  try {
    const res = await syncItemsData(isManual);
    if (res && res.success === false) {
      let msg = "Failed to sync items";
      if (res.reason === "unlicensed") msg = "Application is not licensed";
      if (res.reason === "no_data") msg = "No items found in API response";
      if (res.reason === "zero_items") msg = "Zero items were saved to database";
      return { status: "error", message: msg };
    }
    return { status: "success", data: res };
  } catch (err) {
    console.error("Items sync IPC error:", err);
    return { status: "error", message: err.message };
  }
});

