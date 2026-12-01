import fs from "fs";
import os from "os";
import path from "path";
import { exec, execFile } from "child_process";
import { promisify } from "util";
import { getMacCupsPrinterName } from "./printerDevice.js";

const execAsync = promisify(exec);
const execFileAsync = promisify(execFile);

export const getRawPrinterExePath = () => {
  const localBin = path.join(process.cwd(), "electron", "bin", "RawPrinter.exe");
  if (fs.existsSync(localBin)) return localBin;
  return localBin;
};

export async function ensureRawPrinterExeCompiled(exePath) {
  if (fs.existsSync(exePath)) return true;

  const csPath = exePath.replace(/\.exe$/i, ".cs");
  if (!fs.existsSync(csPath)) return false;

  const cscPaths = [
    "C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe",
    "C:\\Windows\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe",
    "csc.exe",
  ];

  for (const compiler of cscPaths) {
    try {
      const binDir = path.dirname(exePath);
      if (!fs.existsSync(binDir)) fs.mkdirSync(binDir, { recursive: true });
      await execFileAsync(compiler, ["/target:exe", `/out:${exePath}`, csPath]);
      if (fs.existsSync(exePath)) {
        console.log("⚡ [NATIVE BUILD] Successfully compiled RawPrinter.exe");
        return true;
      }
    } catch (err) {
      // Continue trying next compiler path
    }
  }
  return false;
}

export async function printRawBuffer(buffer, printerName) {
  const tmpFile = path.join(os.tmpdir(), `receipt_${Date.now()}.bin`);
  fs.writeFileSync(tmpFile, buffer);

  try {
    if (os.platform() === "win32") {
      const exePath = getRawPrinterExePath();
      const compiled = await ensureRawPrinterExeCompiled(exePath);

      if (compiled && fs.existsSync(exePath)) {
        // Direct Native C# Execution (Sub-20ms execution)
        const { stdout } = await execFileAsync(exePath, [printerName, tmpFile]);
        console.log(`⚡ [LIGHTNING SPOOLER] ${stdout.trim()}`);
      } else {
        // Fast PowerShell fallback (if compilation is unavailable)
        const safePrinterName = printerName
          .replace(/`/g, "``")
          .replace(/\$/g, "`$")
          .replace(/"/g, '`"');

        const psScript = `
$ErrorActionPreference = "Stop"
$printerName = "${safePrinterName}"
$filePath = "${tmpFile.replace(/\\/g, "\\\\")}"
$bytes = [System.IO.File]::ReadAllBytes($filePath)

if (-not ([System.Management.Automation.PSTypeName]'RawPrinterHelper').Type) {
Add-Type -TypeDefinition @"
using System;
using System.IO;
using System.Runtime.InteropServices;

public class RawPrinterHelper {
  [DllImport("winspool.drv", SetLastError=true, CharSet=CharSet.Auto)]
  public static extern bool OpenPrinter(string pPrinterName, out IntPtr phPrinter, IntPtr pDefault);

  [DllImport("winspool.drv", SetLastError=true, CharSet=CharSet.Auto)]
  public static extern bool StartDocPrinter(IntPtr hPrinter, int level, [In] DOCINFO di);

  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool StartPagePrinter(IntPtr hPrinter);

  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool WritePrinter(IntPtr hPrinter, byte[] bytes, int count, out int written);

  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool EndPagePrinter(IntPtr hPrinter);

  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool EndDocPrinter(IntPtr hPrinter);

  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool ClosePrinter(IntPtr hPrinter);

  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Auto)]
  public class DOCINFO {
    [MarshalAs(UnmanagedType.LPTStr)] public string pDocName;
    [MarshalAs(UnmanagedType.LPTStr)] public string pOutputFile;
    [MarshalAs(UnmanagedType.LPTStr)] public string pDataType;
  }

  public static bool SendBytes(string printerName, byte[] bytes) {
    IntPtr hPrinter = IntPtr.Zero;
    if (!OpenPrinter(printerName, out hPrinter, IntPtr.Zero)) return false;

    DOCINFO di = new DOCINFO();
    di.pDocName = "Receipt";
    di.pDataType = "RAW";

    if (!StartDocPrinter(hPrinter, 1, di)) {
      ClosePrinter(hPrinter);
      return false;
    }

    StartPagePrinter(hPrinter);

    int written = 0;
    bool success = WritePrinter(hPrinter, bytes, bytes.Length, out written);

    EndPagePrinter(hPrinter);
    EndDocPrinter(hPrinter);
    ClosePrinter(hPrinter);

    return success && (written == bytes.Length);
  }
}
"@
}

$success = [RawPrinterHelper]::SendBytes($printerName, $bytes)
if (-not $success) {
    Write-Error "SendBytes failed for printer: $printerName"
    exit 1
}
`;
        const psFile = path.join(os.tmpdir(), `print_${Date.now()}.ps1`);
        fs.writeFileSync(psFile, psScript);
        try {
          await execAsync(
            `powershell -ExecutionPolicy Bypass -NoProfile -File "${psFile}"`,
          );
        } finally {
          if (fs.existsSync(psFile)) fs.unlinkSync(psFile);
        }
      }
    } else {
      const finalPrinter = await getMacCupsPrinterName(printerName);
      await execAsync(
        `lpr -l -P "${finalPrinter.replace(/"/g, '\\"')}" "${tmpFile.replace(/"/g, '\\"')}"`,
      );
    }
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
}
