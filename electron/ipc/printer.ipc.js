import { ipcMain } from "electron";
import { getThermalOrDefaultPrinter } from "../services/escpos.service.js";

ipcMain.handle("get-default-printer", async () => {
  try {
    const printer = await getThermalOrDefaultPrinter();
    return { status: "success", printer: printer?.name || "Unknown Printer" };
  } catch (error) {
    return { status: "error", message: error.message };
  }
});