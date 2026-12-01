import { ipcMain } from "electron";
import {
  getAppSettingSqlite,
  setAppSettingSqlite,
} from "../repositories/settings.sqlite.repo.js";

ipcMain.handle("get-app-setting", (_, key) => {
  return getAppSettingSqlite(key);
});

ipcMain.handle("save-app-setting", (_, key, value) => {
  if (typeof key === "object" && key !== null) {
    return setAppSettingSqlite(key.key, key.value);
  }
  return setAppSettingSqlite(key, value);
});
