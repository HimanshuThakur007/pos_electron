import { ipcMain } from "electron";
import {
  startHourlySummarySync,
  triggerHourlySummarySync,
} from "../services/hourlySummarySync.js";
import { getHourlySalesSummarySqlite } from "../repositories/transaction.sqlite.repo.js";

ipcMain.handle(
  "trigger-hourly-summary-sync",
  async (_, { fyCode, dateStr, hour } = {}) => {
    return await triggerHourlySummarySync(fyCode, dateStr, hour);
  },
);

ipcMain.handle(
  "get-hourly-summary-data",
  async (_, { fyCode, dateStr, hour } = {}) => {
    return getHourlySalesSummarySqlite(fyCode, dateStr, hour);
  },
);

ipcMain.handle("start-hourly-summary-sync", async (_, { fyCode } = {}) => {
  startHourlySummarySync(fyCode);
  return { success: true };
});
