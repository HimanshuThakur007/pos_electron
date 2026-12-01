import { useState } from "react";
import toast from "react-hot-toast";
import { type TabType } from "../features/syncDashboard/DashboardTabs";
import { executePrintReceipt, formatDateDDMMYYYY } from "./usePosPrinting";
import { formatDateTimeIST } from "../core/utils/syncDashboardUtils";

export function useSyncDashboardExport(
  activeTab: TabType,
  activeData: any[],
  branchCode: string,
  fyCode: string,
) {
  const [reprintingBillNo, setReprintingBillNo] = useState<string | null>(null);

  const handleExport = () => {
    const dataToExport = activeData;
    if (!dataToExport || dataToExport.length === 0) {
      toast.error("No data to export");
      return;
    }

    const headers = Object.keys(dataToExport[0]);
    const headerRow = headers
      .map((key) => {
        const label = key.replace(/_/g, " ").toUpperCase();
        if (label.includes(",") || label.includes('"')) {
          return `"${label.replace(/"/g, '""')}"`;
        }
        return label;
      })
      .join(",");

    const csvRows = dataToExport.map((row) => {
      return headers
        .map((key) => {
          let val = row[key];
          if (typeof val === "object" && val !== null) {
            val = JSON.stringify(val);
          }

          let strVal = String(val ?? "");

          if (
            strVal &&
            strVal !== "—" &&
            (key.toLowerCase().includes("time") ||
              key.toLowerCase().includes("date") ||
              key.toLowerCase().includes("_at"))
          ) {
            strVal = formatDateTimeIST(strVal);
          } else if (
            strVal &&
            (key.toLowerCase().includes("mobile") ||
              key.toLowerCase().includes("phone") ||
              key.toLowerCase().includes("code") ||
              key.toLowerCase().includes("no") ||
              /^\d{10,}$/.test(strVal))
          ) {
            strVal = `${strVal}\t`;
          }

          if (
            strVal.includes(",") ||
            strVal.includes('"') ||
            strVal.includes("\n")
          ) {
            strVal = `"${strVal.replace(/"/g, '""')}"`;
          }
          return strVal;
        })
        .join(",");
    });

    if (activeTab === "stocks") {
      const totalStockQty = dataToExport.reduce((sum, item) => {
        const q =
          item.Stock_Qty ??
          item.stock_qty ??
          item.stock ??
          item.qty ??
          item.StockQty ??
          0;
        const num = Number(q);
        return sum + (isNaN(num) ? 0 : num);
      }, 0);

      const totalRow = headers
        .map((key, idx) => {
          const isQty = /stock.*qty|^qty$/i.test(key);
          const firstNonQtyIndex = headers.findIndex(
            (k) => !/stock.*qty|^qty$/i.test(k),
          );
          if (isQty) {
            return String(Number(totalStockQty.toFixed(3)));
          }
          if (idx === (firstNonQtyIndex !== -1 ? firstNonQtyIndex : 0)) {
            return `"TOTAL SUMMARY"`;
          }
          return `""`;
        })
        .join(",");

      csvRows.push(totalRow);
    }

    const csvString = [headerRow, ...csvRows].join("\n");

    const blob = new Blob(["\uFEFF" + csvString], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStr = new Date().toISOString().split("T")[0];
    const tabPrefix =
      activeTab === "retailBills" || activeTab === "retailSync"
        ? "saleBilling"
        : activeTab === "b2bBills" || activeTab === "b2bSync"
          ? "b2bSaleBill"
          : activeTab;
    link.setAttribute("href", url);
    link.setAttribute("download", `${tabPrefix}_export_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Exported successfully!");
  };

  const handleSecureExport = async () => {
    if (!activeData || activeData.length === 0) {
      toast.error("No data to export");
      return;
    }

    const toastId = toast.loading("Generating secure backup for Admin...");

    await new Promise((resolve) => setTimeout(resolve, 50));

    const user_uid = localStorage.getItem("user_uid") || "";
    const fyLast2 = fyCode.slice(-2);
    const password = `${branchCode}${user_uid}${fyLast2}`;
    const jsonString = JSON.stringify(activeData, null, 2);

    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    const tabPrefix =
      activeTab === "retailBills" || activeTab === "retailSync"
        ? "saleBilling"
        : activeTab === "b2bBills" || activeTab === "b2bSync"
          ? "b2bSaleBill"
          : activeTab;
    const fileName = `${tabPrefix}_secure_backup_${branchCode}${dateStr}${user_uid}${fyLast2}.html`;

    if (window.posApi && (window.posApi as any).exportSecureBackup) {
      try {
        const res = await (window.posApi as any).exportSecureBackup({
          jsonString,
          password,
          fileName,
        });
        if (res.canceled) return toast.dismiss(toastId);

        if (res.success) {
          toast.success(`Secure backup saved to: ${res.filePath}`, {
            id: toastId,
          });
        } else {
          toast.error("Failed to save backup: " + res.error, { id: toastId });
        }
      } catch (e: any) {
        toast.error("Error: " + e.message, { id: toastId });
      }
    } else {
      toast.dismiss(toastId);
    }
  };

  const handleReprint = async (bill: any) => {
    if (reprintingBillNo) return;
    setReprintingBillNo(bill.bill_no);
    try {
      const userName = localStorage.getItem("user_name") || "Cashier";
      let storeDetails = {
        name: "MARKET NINETY NINE PVT LTD.",
        address: "Pacific Mall, Jasola, New Delhi",
        phone: "1234567890",
        gstin: "07AAACA1234A1Z5",
        cin: "U52100DL2018PTC334668",
      };

      if (window.posApi && (window.posApi as any).getBranchByCode) {
        const branch = await (window.posApi as any).getBranchByCode(branchCode);
        if (branch) {
          storeDetails.address = branch.Address || storeDetails.address;
          storeDetails.phone =
            branch.branch_Phone_Number || branch.phoneNo || storeDetails.phone;
          storeDetails.gstin =
            branch.Gst_Number || branch.gstin || storeDetails.gstin;
        }
      }

      let cartItems = bill.cart_items;
      if (typeof cartItems === "string") {
        try {
          cartItems = JSON.parse(cartItems);
        } catch (e) {
          cartItems = [];
        }
      }

      const isBillB2B = bill.bill_no?.startsWith("B");
      const isBillReturn =
        bill.bill_no?.startsWith("R") ||
        bill.doc_type === 3 ||
        bill.doc_type === "3" ||
        bill.isSaleReturn ||
        bill.is_sale_return;

      const reprintData = {
        isReprint: true,
        isSaleReturn: isBillReturn,
        doc_type: isBillReturn ? 3 : isBillB2B ? 2 : 1,
        storeDetails,
        billDetails: {
          billNo: bill.bill_no,
          date: formatDateDDMMYYYY(bill.created_at || bill.time || new Date()),
          cashier: userName,
          customerName: bill.customer_name || "Walk-in",
          customerMobile: bill.customer_mobile,
          paymentMode: bill.payment_mode,
          transactionRef: bill.transaction_ref,
          customerGstin: bill.customer_gstin || bill.gst_number || "",
          isB2B: isBillB2B,
          isSaleReturn: isBillReturn,
          doc_type: isBillReturn ? 3 : isBillB2B ? 2 : 1,
          company_name: bill.company_name,
          gst_address: bill.gst_address,
          tax_region: bill.tax_region,
          isReprint: true,
        },
        cart: Array.isArray(cartItems)
          ? cartItems.map((item: any) => {
              const qty = Number(item.qty || 1);
              const price = Number(item.price || 0);
              const totalLineDiscount =
                Number(item.discount || 0) +
                Number(item.coupon_discount_amt || 0);
              return {
                ...item,
                itemCode: item.itemCode || item.item_code || "",
                itemName: item.itemName || item.item_name || "",
                printDesc:
                  item.printDesc ||
                  item.print_desc ||
                  item.itemName ||
                  item.item_name ||
                  "",
                qty,
                price,
                discount: totalLineDiscount,
                isDiscountTotal: true,
                subtotal:
                  item.subtotal !== undefined
                    ? Number(item.subtotal)
                    : Math.max(0, price * qty - totalLineDiscount),
                tax: Number(item.tax || 0),
                hsn_code: item.hsn_code
                  ? String(item.hsn_code).split(".")[0]
                  : "",
              };
            })
          : [],
        totals: {
          totalQty: bill.total_qty,
          grossAmount: bill.gross_amount,
          totalDiscount: bill.total_discount,
          taxableValue: bill.taxable_value,
          totalTax: bill.total_tax,
          roundOff: bill.round_off,
          grandTotal: bill.grand_total,
          amountReceived: bill.amount_received,
          balance: (bill.amount_received || 0) - (bill.grand_total || 0),
        },
      };

      const toastId = toast.loading("Printing receipt...");
      const result = await executePrintReceipt(reprintData);
      if (result?.status === "success") {
        toast.success("Receipt printed successfully", { id: toastId });
      }
    } catch (error) {
      console.error("Failed to reprint bill:", error);
      toast.error("Failed to reprint bill");
    } finally {
      setReprintingBillNo(null);
    }
  };

  return {
    handleExport,
    handleSecureExport,
    handleReprint,
    reprintingBillNo,
  };
}
