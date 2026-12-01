import { ipcMain } from "electron";
import { db } from "../database/sqlite.js";

const log = console;

ipcMain.handle("get-db-size", () => {
  try {
    const pageCount = db.prepare("PRAGMA page_count").get();
    const pageSize = db.prepare("PRAGMA page_size").get();
    return (
      (pageCount ? pageCount.page_count : 0) *
      (pageSize ? pageSize.page_size : 0)
    );
  } catch (err) {
    log.error("Failed to get DB size", err);
    return 0;
  }
});
