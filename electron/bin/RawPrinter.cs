using System;
using System.IO;
using System.Runtime.InteropServices;

namespace DesktopPOS {
    class RawPrinter {
        [DllImport("winspool.drv", SetLastError = true, CharSet = CharSet.Auto)]
        public static extern bool OpenPrinter(string pPrinterName, out IntPtr phPrinter, IntPtr pDefault);

        [DllImport("winspool.drv", SetLastError = true, CharSet = CharSet.Auto)]
        public static extern bool StartDocPrinter(IntPtr hPrinter, int level, [In] DOCINFO di);

        [DllImport("winspool.drv", SetLastError = true)]
        public static extern bool StartPagePrinter(IntPtr hPrinter);

        [DllImport("winspool.drv", SetLastError = true)]
        public static extern bool WritePrinter(IntPtr hPrinter, byte[] bytes, int count, out int written);

        [DllImport("winspool.drv", SetLastError = true)]
        public static extern bool EndPagePrinter(IntPtr hPrinter);

        [DllImport("winspool.drv", SetLastError = true)]
        public static extern bool EndDocPrinter(IntPtr hPrinter);

        [DllImport("winspool.drv", SetLastError = true)]
        public static extern bool ClosePrinter(IntPtr hPrinter);

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Auto)]
        public class DOCINFO {
            [MarshalAs(UnmanagedType.LPTStr)] public string pDocName;
            [MarshalAs(UnmanagedType.LPTStr)] public string pOutputFile;
            [MarshalAs(UnmanagedType.LPTStr)] public string pDataType;
        }

        public static int Main(string[] args) {
            if (args.Length < 2) {
                Console.Error.WriteLine("Usage: RawPrinter.exe <PrinterName> <FilePath>");
                return 1;
            }

            string printerName = args[0];
            string filePath = args[1];

            if (!File.Exists(filePath)) {
                Console.Error.WriteLine("Error: File not found - " + filePath);
                return 2;
            }

            IntPtr hPrinter = IntPtr.Zero;
            try {
                byte[] bytes = File.ReadAllBytes(filePath);

                if (!OpenPrinter(printerName, out hPrinter, IntPtr.Zero)) {
                    Console.Error.WriteLine("Error: OpenPrinter failed for printer - " + printerName);
                    return 3;
                }

                DOCINFO di = new DOCINFO();
                di.pDocName = "POS Receipt";
                di.pDataType = "RAW";

                if (!StartDocPrinter(hPrinter, 1, di)) {
                    ClosePrinter(hPrinter);
                    Console.Error.WriteLine("Error: StartDocPrinter failed.");
                    return 4;
                }

                StartPagePrinter(hPrinter);

                int written = 0;
                bool success = WritePrinter(hPrinter, bytes, bytes.Length, out written);

                EndPagePrinter(hPrinter);
                EndDocPrinter(hPrinter);
                ClosePrinter(hPrinter);

                if (success && written == bytes.Length) {
                    Console.WriteLine("SUCCESS: Sent " + written + " bytes to " + printerName);
                    return 0;
                } else {
                    Console.Error.WriteLine("Error: WritePrinter failed. Written: " + written + "/" + bytes.Length);
                    return 5;
                }
            } catch (Exception ex) {
                if (hPrinter != IntPtr.Zero) {
                    try { ClosePrinter(hPrinter); } catch {}
                }
                Console.Error.WriteLine("Error: " + ex.Message);
                return 6;
            }
        }
    }
}
