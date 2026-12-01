import { BrowserWindow } from "electron";
import os from "os";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

let cachedPrinterObj = null;
let lastPrinterCheck = 0;
let cachedCupsQueue = {};
let lastCupsCheck = 0;

export async function getOsDefaultPrinterName() {
  try {
    if (os.platform() === "win32") {
      const { stdout } = await execAsync(
        `powershell -NoProfile -Command "(Get-CimInstance Win32_Printer | Where-Object {$_.Default -eq $true}).Name"`,
      );
      const name = stdout.trim();
      if (name) return name;
    } else if (os.platform() === "darwin" || os.platform() === "linux") {
      const { stdout } = await execAsync("lpstat -d");
      const match = stdout.match(/system default destination:\s*(.+)/i);
      if (match && match[1]) return match[1].trim();
    }
  } catch (err) {
    console.warn("Native OS default printer query check:", err.message);
  }
  return null;
}

export async function getThermalOrDefaultPrinter(existingWindow = null) {
  const now = Date.now();
  if (cachedPrinterObj && now - lastPrinterCheck < 20000) {
    return cachedPrinterObj;
  }

  let win = existingWindow;
  let createdWin = false;

  if (!win || win.isDestroyed()) {
    const allWins = BrowserWindow.getAllWindows();
    if (allWins.length > 0) {
      win = allWins[0];
    } else {
      win = new BrowserWindow({
        show: false,
        webPreferences: { spellcheck: false },
      });
      createdWin = true;
    }
  }

  try {
    const printers = await win.webContents.getPrintersAsync();
    if (!printers || printers.length === 0) {
      throw new Error("No printers found on system. Please connect a printer.");
    }

    // 1. Instant Electron Native `isDefault === true` printer (0ms delay)
    const electronDefault = printers.find((p) => p.isDefault);
    if (electronDefault) {
      console.log("🖨️ Selected Default Printer:", electronDefault.name);
      cachedPrinterObj = electronDefault;
      lastPrinterCheck = now;
      return electronDefault;
    }

    // 2. Native OS Default Printer Query Fallback
    const nativeDefaultName = await getOsDefaultPrinterName();
    if (nativeDefaultName) {
      const normNative = nativeDefaultName
        .toLowerCase()
        .replace(/[\s\-_]+/g, "");
      const matched = printers.find(
        (p) =>
          p.name.toLowerCase() === nativeDefaultName.toLowerCase() ||
          p.name.toLowerCase().replace(/[\s\-_]+/g, "") === normNative,
      );
      if (matched) {
        cachedPrinterObj = matched;
        lastPrinterCheck = now;
        return matched;
      }
      const res = { name: nativeDefaultName, isDefault: true };
      cachedPrinterObj = res;
      lastPrinterCheck = now;
      return res;
    }

    // 3. Fallback to first available printer
    const fallback = printers[0];
    cachedPrinterObj = fallback;
    lastPrinterCheck = now;
    return fallback;
  } finally {
    if (createdWin && win && !win.isDestroyed()) {
      win.destroy();
    }
  }
}

export async function getMacCupsPrinterName(printerName) {
  if (!printerName) return "";
  const now = Date.now();
  if (cachedCupsQueue[printerName] && now - lastCupsCheck < 60000) {
    return cachedCupsQueue[printerName];
  }

  try {
    const { stdout } = await execAsync("lpstat -p");
    const lines = stdout.split("\n");
    const cupsPrinters = lines
      .map((l) => {
        const match = l.match(/^printer\s+([^\s]+)/);
        return match ? match[1] : null;
      })
      .filter(Boolean);

    if (cupsPrinters.length === 0) {
      cachedCupsQueue[printerName] = printerName;
      lastCupsCheck = now;
      return printerName;
    }

    if (cupsPrinters.includes(printerName)) {
      cachedCupsQueue[printerName] = printerName;
      lastCupsCheck = now;
      return printerName;
    }

    const normTarget = printerName.toLowerCase().replace(/[\s\-_]+/g, "");
    for (const cupsName of cupsPrinters) {
      const normCups = cupsName.toLowerCase().replace(/[\s\-_]+/g, "");
      if (normCups === normTarget) {
        cachedCupsQueue[printerName] = cupsName;
        lastCupsCheck = now;
        return cupsName;
      }
    }

    cachedCupsQueue[printerName] = printerName;
    lastCupsCheck = now;
    return printerName;
  } catch (err) {
    return printerName;
  }
}
