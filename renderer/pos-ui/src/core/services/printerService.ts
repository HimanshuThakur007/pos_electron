import toast from "react-hot-toast";

export function formatDateDDMMYYYY(raw?: any) {
  if (!raw) {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    const ddmmMatch = trimmed.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
    if (ddmmMatch) {
      const [, p1, p2, p3] = ddmmMatch;
      if (parseInt(p1, 10) <= 31 && parseInt(p2, 10) <= 12) {
        return `${p1}/${p2}/${p3}`;
      }
    }
  }
  const dateObj = new Date(raw);
  if (isNaN(dateObj.getTime())) {
    if (typeof raw === "string") return raw.split("T")[0].split(" ")[0];
    return "";
  }
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const year = dateObj.getFullYear();
  return `${day}/${month}/${year}`;
}

export async function executePrintReceipt(data: any) {
  const printStartTime = performance.now();
  console.log(
    "🚀 [PRINT TRIGGERED] Sending raw receipt data to printer engine...",
  );
  const receiptData = { ...data };

  if (receiptData.cart && Array.isArray(receiptData.cart)) {
    receiptData.cart = receiptData.cart.map((item: any) => ({
      ...item,
      itemCode: item.itemCode || item.item_code || "",
      itemName: item.itemName || item.item_name || "",
      printDesc:
        item.printDesc ||
        item.print_desc ||
        item.itemName ||
        item.item_name ||
        "",
      hsn_code: item.hsn_code ? String(item.hsn_code).split(".")[0] : "",
    }));
  }

  try {
    if (window.posApi && (window.posApi as any).printEscposReceipt) {
      const escResult = await (window.posApi as any).printEscposReceipt(
        receiptData,
      );
      const duration = (performance.now() - printStartTime).toFixed(2);
      const targetPrinter = escResult?.printerName || "Default Printer";

      if (escResult?.status === "success") {
        console.log(`🖨️ [DEFAULT PRINTER] Target Printer: "${targetPrinter}"`);
        console.log(
          `⏱️ [PRINT SPEED] Receipt sent to printer "${targetPrinter}" in ${duration} ms (Status: success)`,
        );
        return { status: "success", duration, printerName: targetPrinter };
      } else {
        console.error(
          `❌ [PRINT ERROR] Printing failed for "${targetPrinter}": ${escResult?.message || "Printer error"}`,
        );
        toast.error(
          `Print Failed (${targetPrinter}): ${escResult?.message || "Printer Error"}`,
        );
        return {
          status: "error",
          message: escResult?.message,
          printerName: targetPrinter,
        };
      }
    }
    return { status: "error", message: "Printer API unavailable" };
  } catch (escError: any) {
    console.error("ESC/POS error:", escError);
    toast.error("Print Error: " + (escError?.message || "Failed"));
    return { status: "error", message: escError?.message };
  }
}
