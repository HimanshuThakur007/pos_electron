import { ipcMain } from "electron";
import {
  getCachedUserSqlite,
  verifyPassword,
  cacheUserLoginSqlite,
} from "../repositories/user.sqlite.repo.js";
import {
  verifyOfflineOtpSqlite,
  checkOfflineOtpUsedTodaySqlite,
} from "../repositories/otp.sqlite.repo.js";

ipcMain.handle("offline-login", async (_, { email, password }) => {
  try {
    const cachedUser = getCachedUserSqlite(email);
    if (!cachedUser) {
      return {
        success: false,
        error: "User has never logged in on this terminal.",
      };
    }

    const isValid = verifyPassword(password, cachedUser.password_hash);
    if (!isValid) {
      return { success: false, error: "Invalid password for offline login." };
    }

    return { success: true, data: JSON.parse(cachedUser.login_payload) };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle(
  "verify-offline-otp",
  async (_, { branchCode, userId, otpValue }) => {
    try {
      const isValid = verifyOfflineOtpSqlite(branchCode, userId, otpValue);
      if (isValid) {
        return { success: true };
      } else {
        return { success: false, error: "Invalid or expired offline OTP." };
      }
    } catch (err) {
      return { success: false, error: err.message };
    }
  },
);

ipcMain.handle("check-offline-otp-used", async (_, { branchCode, userId }) => {
  try {
    const isUsed = checkOfflineOtpUsedTodaySqlite(branchCode, userId);
    return { success: true, isUsed };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle("cache-user-login", async (_, { email, password, payload }) => {
  try {
    cacheUserLoginSqlite(email, password, payload);
    return { success: true };
  } catch (err) {
    console.error("Cache user login error:", err);
    return { success: false, error: err.message };
  }
});
