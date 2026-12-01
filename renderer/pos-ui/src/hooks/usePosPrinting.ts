import { useMemo, useCallback } from "react";


import { executePrintReceipt, formatDateDDMMYYYY } from "../core/services/printerService";
export { executePrintReceipt, formatDateDDMMYYYY };

export function usePosPrinting(
  branchInfo: any,
  userDetails: any,
  cart: any[],
  totals: any,
  selectedCustomer: any,
  customerKeyword: string,
  isB2B: boolean,
  generateInvoiceNumber: () => string,
) {
  const printBillData = useMemo(
    () => ({
      storeDetails: {
        name: "MARKET NINETY NINE PVT LTD.",
        address: branchInfo.address || "Pacific Mall, Jasola, New Delhi",
        phone: branchInfo.phoneNo || "1234567890",
        gstin: branchInfo.gstin || "07AAACA1234A1Z5",
        cin: "U52100DL2018PTC334668",
      },
      billDetails: {
        billNo: generateInvoiceNumber(),
        date: formatDateDDMMYYYY(new Date()),
        cashier: userDetails.userName,
        customerName:
          (Array.isArray(selectedCustomer)
            ? selectedCustomer[0]?.name
            : selectedCustomer?.name) ||
          selectedCustomer?.company_name ||
          "Walk-in",
        customerMobile:
          (Array.isArray(selectedCustomer)
            ? selectedCustomer[0]?.mobile
            : selectedCustomer?.mobile) || "",
        customerGstin: isB2B
          ? (Array.isArray(selectedCustomer)
              ? selectedCustomer[0]?.gstin
              : selectedCustomer?.gstin) ||
            customerKeyword ||
            ""
          : "",
      },
      cart: cart.map((item: any) => {
        const {
          couponDiscount,
          lineTotalDiscount,
          lineCouponDiscount,
          ...rest
        } = item;
        const totalLineDiscount =
          lineTotalDiscount !== undefined
            ? Number(lineTotalDiscount)
            : Number(item.discount || 0) * Number(item.qty || 1);
        return {
          ...rest,
          printDesc: item.printDesc || "",
          schm_type: item.schm_type || "",
          schm_camp_grp: item.schm_camp_grp || "",
          hsn_code: item.hsn_code ? String(item.hsn_code).split(".")[0] : "",
          discount: totalLineDiscount,
          isDiscountTotal: true,
          subtotal: Math.max(
            0,
            (Number(item.price) || 0) * (Number(item.qty) || 1) -
              totalLineDiscount,
          ),
        };
      }),
      totals: {
        totalQty: totals.totalQty,
        grossAmount: totals.grossAmount,
        totalDiscount: totals.totalDiscount,
        taxableValue: totals.taxableValue,
        totalTax: totals.totalTax,
        roundOff: totals.roundOff,
        grandTotal: totals.roundedGrandTotal,
      },
    }),
    [
      branchInfo,
      generateInvoiceNumber,
      userDetails.userName,
      cart,
      totals,
      selectedCustomer,
      customerKeyword,
      isB2B,
    ],
  );

  const handlePrintReceipt = useCallback(
    async (data?: any) => {
      const receiptData = data ? { ...data } : { ...printBillData };
      await executePrintReceipt(receiptData);
    },
    [printBillData],
  );

  return { printBillData, handlePrintReceipt };
}
