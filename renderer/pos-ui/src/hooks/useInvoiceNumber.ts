import { useState, useEffect, useCallback } from "react";

export function useInvoiceNumber(
  userDetails: any,
  isB2B: boolean = false,
  isSaleReturn: boolean = false,
) {
  const [invoiceCounter, setInvoiceCounter] = useState(1);
  const [lastBill, setLastBill] = useState<any>(null);
  const [isInvoiceLoading, setIsInvoiceLoading] = useState(true);

  const docType = isSaleReturn ? 3 : isB2B ? 2 : 1;

  useEffect(() => {
    const initCounter = async () => {
      setIsInvoiceLoading(true);
      try {
        const branchCode = localStorage.getItem("branch_code") || "";
        const terminalCode = localStorage.getItem("terminal_code") || "";
        const cashierId = localStorage.getItem("user_id") || "";
        const fyCode = localStorage.getItem("fy_code") || "";

        let bill = await (window as any).posApi?.getLastBill({
          branch_code: branchCode,
          terminal_code: terminalCode,
          cashier_id: cashierId,
          fy_code: fyCode,
          isB2B: isB2B,
          isSaleReturn: isSaleReturn,
          doc_type: docType,
        });

        const lastSynced = await (window as any).posApi?.getLastSyncedInvoice({
          branch_code: branchCode,
          terminal_code: terminalCode,
          cashier_id: cashierId,
          fy_code: fyCode,
          isB2B: isB2B,
          isSaleReturn: isSaleReturn,
          doc_type: docType,
        });

        const currentFy = fyCode.length >= 2 ? fyCode.slice(-2) : "";
        let localNum = 0;
        let syncedNum = 0;

        if (bill && bill.bill_no) {
          const isBillB2B = bill.bill_no.startsWith("B");
          const isBillReturn = bill.bill_no.startsWith("R");
          const matches = isSaleReturn
            ? isBillReturn
            : isB2B
              ? isBillB2B
              : !isBillB2B && !isBillReturn;

          if (!matches) {
            const allTxns =
              (await (window as any).posApi?.getTransactions({
                branch_code: branchCode,
                terminal_code: terminalCode,
                user_id: cashierId,
                fy_code: fyCode,
                doc_type: docType,
              })) || [];
            bill =
              allTxns.find((t: any) =>
                isSaleReturn
                  ? t.bill_no.startsWith("R")
                  : isB2B
                    ? t.bill_no.startsWith("B")
                    : !t.bill_no.startsWith("B") && !t.bill_no.startsWith("R"),
              ) || null;
          }
        }

        if (bill && bill.bill_no) {
          setLastBill(bill);
          let parsedNum = 0,
            parsedFy = "";
          if (bill.bill_no.includes("-")) {
            const parts = bill.bill_no.split("-");
            parsedFy = parts[0].slice(-2);
            parsedNum = parseInt(parts[1], 10) || 0;
          } else if (bill.bill_no.length >= 6) {
            parsedFy = bill.bill_no.slice(0, -6).slice(-2);
            parsedNum = parseInt(bill.bill_no.slice(-6), 10) || 0;
          }
          if (parsedFy === currentFy) localNum = parsedNum;
        } else {
          setLastBill(null);
        }

        if (lastSynced) {
          if (lastSynced.current_number !== undefined)
            syncedNum = parseInt(lastSynced.current_number, 10) || 0;
          else if (lastSynced.bill_no) {
            if (lastSynced.bill_no.includes("-"))
              syncedNum = parseInt(lastSynced.bill_no.split("-")[1], 10) || 0;
            else if (lastSynced.bill_no.length >= 6)
              syncedNum = parseInt(lastSynced.bill_no.slice(-6), 10) || 0;
          }
        }

        setInvoiceCounter((prev) =>
          Math.max(prev, Math.max(localNum, syncedNum) + 1),
        );
      } catch (err) {
        console.error("Failed to fetch last bill:", err);
      } finally {
        setIsInvoiceLoading(false);
      }
    };
    initCounter();
  }, [isB2B, isSaleReturn, docType]);

  const generateInvoiceNumber = useCallback(() => {
    const branch = String(
      userDetails.branchCode || localStorage.getItem("branch_code") || "",
    );
    const fBranch = branch.length > 0 ? "J" + branch.slice(1) : "";
    const fy = (
      userDetails.fyCode ||
      localStorage.getItem("fy_code") ||
      ""
    ).slice(-2);
    const terminal = String(
      userDetails.terminalCode || localStorage.getItem("terminal_code") || "",
    );
    const no = String(invoiceCounter).padStart(6, "0");
    const prefix = isSaleReturn
      ? "R" + (fBranch ? fBranch.slice(1) : "")
      : isB2B
        ? "B" + (fBranch ? fBranch.slice(1) : "")
        : fBranch;
    return `${prefix}${terminal}${fy}${no}`;
  }, [
    userDetails.branchCode,
    userDetails.terminalCode,
    userDetails.fyCode,
    invoiceCounter,
    isB2B,
    isSaleReturn,
  ]);

  return {
    invoiceCounter,
    setInvoiceCounter,
    lastBill,
    setLastBill,
    generateInvoiceNumber,
    isInvoiceLoading,
  };
}
