/**
 * escpos.service.js — Facade entry point for ESC/POS Thermal Printing Service.
 * Re-exports printing operations from the modular ./printing/ service directory.
 */

export {
  printEscPosReceipt,
  getThermalOrDefaultPrinter,
  getOsDefaultPrinterName,
  getMacCupsPrinterName,
  printRawBuffer,
  ensureRawPrinterExeCompiled,
  getRawPrinterExePath,
  line,
  center,
  leftRight,
  col,
  numberToWords,
  wrapText,
  LINE_WIDTH,
} from "./printing/index.js";
