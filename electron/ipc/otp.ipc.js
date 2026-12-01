import { ipcMain } from "electron";
import { syncOtpData } from "../services/sync.js";
import { getOtpCountSqlite } from "../repositories/otp.sqlite.repo.js";

ipcMain.handle("sync-otps", async (_, isManual) => {
  try {
    const res = await syncOtpData(isManual);
    if (res && res.success === false) {
      let msg = "Failed to sync OTPs";
      if (res.reason === "unlicensed") msg = "Application is not licensed";
      return { status: "error", message: msg };
    }
    return { status: "success", data: res };
  } catch (err) {
    console.error("Manual OTP sync error:", err);
    return { status: "error", message: err.message };
  }
});

ipcMain.handle("get-otp-count", () => {
  return getOtpCountSqlite();
});
