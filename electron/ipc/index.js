/**
 * Central IPC Handler Registration Barrel
 * Registers all domain IPC handlers cleanly with Electron main process.
 */

import "./item.ipc.js";
import "./system.ipc.js";
import "./stock.ipc.js";
import "./scheme.ipc.js";
import "./branch.ipc.js";
import "./transaction.ipc.js";
import "./hold_sales.ipc.js";
import "./printer.ipc.js";
import "./escpos.ipc.js";
import "./device.ipc.js";
import "./license.ipc.js";
import "./session.ipc.js";
import "./remembered_users.ipc.js";
import "./terminal_session.ipc.js";
import "./auth.ipc.js";
import "./cart_log.ipc.js";
import "./export.ipc.js";
import "./chatbot.ipc.js";
import "./otp.ipc.js";
import "./database.ipc.js";
import "./hourlySummary.ipc.js";
import "./edc.ipc.js";
import "./settings.ipc.js";

export function registerIpcHandlers() {
  console.log("🔌 [IPC ENGINE] All 23 domain IPC handlers successfully registered.");
}
