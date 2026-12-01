import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { type CartItem } from "../core/utils/posUtils";
import toast from "react-hot-toast";
import { useInvoiceNumber } from "./useInvoiceNumber";
import { usePosPrinting } from "./usePosPrinting";
import { useHoldSales } from "./useHoldSales";
import { useTransactions } from "./useTransactions";
import { useApi } from "./useApi";

export function usePosBilling(
  cart: CartItem[],
  totals: any,
  userDetails: any,
  branchInfo: any,
  clearCart: () => void,
  setSearchTerm: (term: string) => void,
  setCart: (cart: CartItem[]) => void,
  scanInputRef: React.RefObject<HTMLInputElement | null>,
  selectedCustomer: any = null,
  setSelectedCustomer?: (customer: any) => void,
  setCustomerKeyword?: (keyword: string) => void,
  isB2B: boolean = false,
  customerKeyword: string = "",
  appliedCoupon: any = null,
  isSaleReturn: boolean = false,
) {
  const navigate = useNavigate();
  const {
    invoiceCounter,
    setInvoiceCounter,
    lastBill,
    setLastBill,
    generateInvoiceNumber,
    isInvoiceLoading,
  } = useInvoiceNumber(userDetails, isB2B, isSaleReturn);

  const { printBillData, handlePrintReceipt } = usePosPrinting(
    branchInfo,
    userDetails,
    cart,
    totals,
    selectedCustomer,
    customerKeyword,
    isB2B,
    generateInvoiceNumber,
  );

  const {
    heldSales,
    showHeldSales,
    setShowHeldSales,
    showHoldNoteModal,
    setShowHoldNoteModal,
    handleHoldSale,
    handleFetchHeldSales,
    handleShowHeldSales,
    handleResumeHeldSale,
  } = useHoldSales(
    cart,
    totals,
    userDetails,
    selectedCustomer,
    clearCart,
    setCart,
    setSelectedCustomer,
    setCustomerKeyword,
    scanInputRef,
  );

  const {
    transactions,
    setTransactions,
    showTransactions,
    setShowTransactions,
    showReprintModal,
    setShowReprintModal,
    reprintTransactions,
    handleShowTransactions,
    handleReprint,
    handleReprintBill,
    isReprinting,
    reprintingBillNo,
  } = useTransactions(userDetails, isB2B, printBillData, handlePrintReceipt);

  const { post } = useApi();

  const handleNewSale = useCallback(() => {
    console.log("Starting new sale...");
    clearCart();
    setSearchTerm("");
    setSelectedCustomer?.(null);
    setCustomerKeyword?.("");
    scanInputRef.current?.focus();
    toast.success("Cart cleared. Ready for new sale.");
  }, [
    clearCart,
    setSearchTerm,
    setSelectedCustomer,
    setCustomerKeyword,
    scanInputRef,
  ]);

  const [isSavingBill, setIsSavingBill] = useState(false);

  const handleSaveBill = useCallback(
    async (
      paymentMode: string,
      _amountReceived: number,
      transactionRef: string = "",
      customer?: any,
      splitPayments?: any[],
    ) => {
      if (isSavingBill) return false;
      if (cart.length === 0) {
        toast.error("Cannot save empty bill!");
        return false;
      }

      setIsSavingBill(true);
      try {
        // Redeem Gift Voucher if present
        if (splitPayments && splitPayments.length > 0) {
          const gvPayment = splitPayments.find((p) => p.mode === "gv");
          if (gvPayment && gvPayment.amount > 0 && gvPayment.rrn) {
            try {
              const { error } = await post(
                `gift-vouchers/${gvPayment.rrn}/redeem`,
                {
                  invoice_no: generateInvoiceNumber(),
                  amount_used: gvPayment.amount,
                  used_branch: userDetails.branchCode || null,
                },
              );

              if (error) {
                toast.error(`Failed to redeem voucher: ${error}`);
                return false; // Stop billing if redemption fails
              }
              toast.success("Gift voucher redeemed successfully!");
            } catch (e: any) {
              toast.error(`Error redeeming voucher: ${e.message}`);
              return false;
            }
          }
        }

        const activeCustomer = customer || selectedCustomer || userDetails;
        const custObj = Array.isArray(activeCustomer)
          ? activeCustomer[0]
          : activeCustomer;
        console.log("Saving bill for customer:", custObj);
        const dateObj = new Date();
        const month_range = `${dateObj.getFullYear()}_${String(dateObj.getMonth() + 1).padStart(2, "0")}`;
        const hour = dateObj.getHours();
        const hour_range = `${String(hour).padStart(2, "0")}-${String(hour + 1).padStart(2, "0")}`;
        const fin_year = userDetails.fyCode || "";
        const financial_year = fin_year.length >= 2 ? fin_year.slice(-2) : "";

        const custGstin = isB2B ? custObj?.gstin || customerKeyword || "" : "";
        const branchGstin = branchInfo?.gstin || "";
        let taxRegion = "CGST/SGST";
        if (isB2B && custGstin && branchGstin) {
          if (custGstin.substring(0, 2) !== branchGstin.substring(0, 2)) {
            taxRegion = "IGST";
          }
        }
        let gstAddress = "";
        if (isB2B && custObj?.selected_address) {
          const addr = custObj.selected_address;
          gstAddress = [
            addr.addr1,
            addr.addr2,
            addr.street,
            addr.district,
            addr.pincode,
          ]
            .filter(Boolean)
            .join(", ");
        }

        let totalQty = 0;
        let grossAmount = 0;
        let totalDiscount = 0;
        let totalTaxableValue = 0;
        let totalTax = 0;
        let totalCGST = 0;
        let totalSGST = 0;
        let totalIGST = 0;

        const cartItems = cart.map((item: any) => {
          const { lineTotalDiscount, lineCouponDiscount, ...rest } = item;

          // The item.discount here is the per-unit discount (scheme + coupon).
          // We need to separate them. item.couponDiscount is the per-unit coupon part.
          const schemeDiscount =
            (item.discount - (item.couponDiscount || 0)) * item.qty;

          // Calculate tax based on price and scheme discount, BEFORE coupon is applied
          const preCouponLineTotal = item.price * item.qty - schemeDiscount;
          const taxRate = item.tax || 0;
          const taxableAmount = Number(
            (preCouponLineTotal / (1 + taxRate / 100)).toFixed(2),
          );
          const taxAmount = Number(
            (preCouponLineTotal - taxableAmount).toFixed(2),
          );

          let cgst = 0,
            sgst = 0,
            igst = 0;
          if (taxRegion === "IGST") {
            igst = taxAmount;
          } else {
            cgst = Number((taxAmount / 2).toFixed(2));
            sgst = Number((taxAmount / 2).toFixed(2));
          }

          const roundedTaxable = taxableAmount;
          const roundedTax = taxAmount;

          totalQty += item.qty;
          grossAmount += item.price * item.qty;
          totalDiscount += item.discount * item.qty;
          totalTaxableValue += roundedTaxable;
          totalTax += roundedTax;
          totalCGST += cgst;
          totalSGST += sgst;
          totalIGST += igst;

          const billItem = {
            ...rest,
            discount: schemeDiscount,
            coupon_discount_amt: item.lineCouponDiscount || 0,
            coupon_offer_type: (lineCouponDiscount || 0) > 0 ? 4 : 0,
            taxable_amount: roundedTaxable,
            tax_amount: roundedTax,
            cgst: cgst,
            sgst: sgst,
            igst: igst,
            mrp: item.price,
            isDiscountTotal: true, // This is the total scheme discount for the line
            total: Math.round((item.price - item.discount) * item.qty),
            subtotal: Math.round((item.price - item.discount) * item.qty),
          };

          return billItem;
        });

        const couponAmount = appliedCoupon?.amount || 0;

        const finalTaxable = Number(totalTaxableValue.toFixed(2));
        const finalTax = Number(totalTax.toFixed(2));

        const invoiceTotal = Number((finalTaxable + finalTax).toFixed(2));

        const sumOfLineSubtotals = cart.reduce(
          (acc, item) => acc + (item.price - item.discount) * item.qty,
          0,
        );

        const grandTotalUnrounded = Number((sumOfLineSubtotals - couponAmount).toFixed(2));
        const roundedGrandTotal = Math.round(grandTotalUnrounded);
        const roundOff = Number(
          (roundedGrandTotal - (invoiceTotal - couponAmount)).toFixed(2),
        );

        const savedAmountReceived = roundedGrandTotal;

        const billData = {
          bill_no: generateInvoiceNumber(),
          branch_code: userDetails.branchCode,
          terminal_code: userDetails.terminalCode,
          cashier_id: parseInt(userDetails.userId) || 0,
          fy_code: userDetails.fyCode,
          current_number: invoiceCounter,
          customer_name: custObj?.name || custObj?.company_name || "Walk-in",
          customer_mobile: custObj?.mobile || "",
          customer_id: custObj?.id || null,
          customer_gstin: custGstin,
          tax_region: taxRegion,
          gst_number: custGstin,
          gst_address: gstAddress,
          company_name: isB2B ? custObj?.company_name || "" : "",
          gst_email: isB2B ? custObj?.email || "" : "",
          gst_mobile: isB2B ? custObj?.mobile || "" : "",
          total_qty: totalQty,
          gross_amount: grossAmount,
          total_discount: totalDiscount,
          taxable_value: parseFloat(totalTaxableValue.toFixed(2)),
          total_tax: parseFloat(totalTax.toFixed(2)),
          round_off: roundOff,
          grand_total: roundedGrandTotal,
          applied_coupon: appliedCoupon?.code || null,
          coupon_amount: couponAmount,
          payment_mode: isSaleReturn ? "CN" : paymentMode,
          tender_mode: isSaleReturn
            ? "CN"
            : splitPayments && splitPayments.length > 1
              ? "split"
              : paymentMode,
          amount_received: savedAmountReceived,
          transaction_ref: transactionRef,
          payments: isSaleReturn
            ? [
                {
                  mode: "CN",
                  amount: savedAmountReceived,
                  rrn: null,
                  paytm_rrn: null,
                  upi_vpa: null,
                  status: "success",
                },
              ]
            : splitPayments && splitPayments.length > 0
              ? splitPayments.map((p) => ({
                  mode: p.mode,
                  amount:
                    p.mode === "cash"
                      ? Math.min(p.amount, roundedGrandTotal)
                      : p.amount,
                  rrn: p.rrn || null,
                  paytm_rrn: p.paytm_rrn || p.rrn || null,
                  upi_vpa: p.upi_vpa || null,
                  merchant_txn_id:
                    p.merchant_txn_id || p.paytm_merchant_txn_id || null,
                  paytm_merchant_txn_id:
                    p.paytm_merchant_txn_id || p.merchant_txn_id || null,
                  paytm_mid: p.paytm_mid || p.edc_mid || null,
                  paytm_tid: p.paytm_tid || p.edc_tid || null,
                  edc_mid: p.edc_mid || p.paytm_mid || null,
                  edc_tid: p.edc_tid || p.paytm_tid || null,
                  txn_time: p.txn_time || null,
                  paytm_response_code: p.paytm_response_code || null,
                  paytm_response_msg: p.paytm_response_msg || null,
                  issuer_masked_card_no: p.issuer_masked_card_no || null,
                  issuing_bank_name: p.issuing_bank_name || null,
                  pay_method: p.pay_method || null,
                  auth_code: p.auth_code || null,
                  card_last4: p.card_last4 || null,
                  ...(p.mode === "gv" && {
                    rrn: p.rrn,
                    paytm_rrn: p.rrn,
                    upi_vpa: null,
                    edc_tid: null,
                  }),
                  status: p.status || "success",
                }))
              : [
                  {
                    mode: paymentMode,
                    amount: savedAmountReceived,
                    rrn:
                      paymentMode === "card" || paymentMode === "upi"
                        ? transactionRef
                        : null,
                    paytm_rrn:
                      paymentMode === "card" || paymentMode === "upi"
                        ? transactionRef
                        : null,
                    upi_vpa: paymentMode === "upi" ? transactionRef : null,
                    status: "success",
                  },
                ],
          cart_items: cartItems,
          time: dateObj.toISOString(),
          created_at: dateObj.toISOString(),
          month_range,
          hour_range,
          fin_year: userDetails.fin_year || "",
          financial_year,
          doc_type: isSaleReturn ? 3 : isB2B ? 2 : 1,
          is_sale_return: isSaleReturn,
        };

        try {
          const res = (await window.posApi?.saveBill(billData)) || {
            status: "error",
            message: "API unavailable",
          };
          if (res.status === "success") {
            // Redeem coupon online
            if (appliedCoupon?.code) {
              post("discount-coupon/redeem", {
                coupon_no: appliedCoupon.code,
                bill_no: billData.bill_no,
              })
                .then((res: any) => {
                  const { data, error } = res || {};
                  console.log("Coupon redeem response:", data);
                  if (error)
                    console.error("Failed to redeem coupon online:", error);
                })
                .catch((err: any) => {
                  console.error("Coupon redeem request failed:", err);
                });
            }

            const receiptDataForPrint = {
              ...printBillData,
              isSaleReturn,
              doc_type: isSaleReturn ? 3 : isB2B ? 2 : 1,
              billDetails: {
                ...printBillData.billDetails,
                billNo: billData.bill_no,
                date: new Date(billData.created_at).toLocaleString(),
                cashier: userDetails.userName,
                customerName: billData.customer_name,
                customerMobile: billData.customer_mobile,
                customerGstin: billData.customer_gstin,
                isB2B: isB2B,
                isSaleReturn: isSaleReturn,
                doc_type: isSaleReturn ? 3 : isB2B ? 2 : 1,
                company_name: billData.company_name,
                gst_address: billData.gst_address,
                gst_email: billData.gst_email,
                paymentMode: billData.payment_mode,
                transactionRef: billData.transaction_ref,
                appliedCoupon: billData.applied_coupon,
                couponAmount: billData.coupon_amount,
              },
              cart: billData.cart_items.map((item: any) => {
                const {
                  couponDiscount,
                  lineTotalDiscount,
                  lineCouponDiscount,
                  ...rest
                } = item;
                const totalItemDiscount =
                  Number(item.discount || 0) +
                  Number(item.coupon_discount_amt || 0);
                return {
                  ...rest,
                  printDesc: item.printDesc || item.itemName || "",
                  schm_type: item.schm_type || "",
                  schm_camp_grp: item.schm_camp_grp || "",
                  hsn_code: item.hsn_code
                    ? String(item.hsn_code).split(".")[0]
                    : "",
                  discount: totalItemDiscount,
                  isDiscountTotal: true,
                  subtotal:
                    item.subtotal !== undefined
                      ? Number(item.subtotal)
                      : Math.max(
                          0,
                          Number(item.price || 0) * Number(item.qty || 1) -
                            totalItemDiscount,
                        ),
                };
              }),
              totals: {
                totalQty: billData.total_qty,
                grossAmount: billData.gross_amount,
                totalDiscount: billData.total_discount,
                taxableValue: billData.taxable_value,
                totalTax: billData.total_tax,
                roundOff: billData.round_off,
                grandTotal: billData.grand_total,
                amountReceived: billData.amount_received,
                balance: billData.amount_received - billData.grand_total,
              },
            };
            handlePrintReceipt(receiptDataForPrint);
            clearCart();
            setSearchTerm("");
            setSelectedCustomer?.(null);
            setCustomerKeyword?.("");

            let syncedNum = 0;
            try {
              const lastSynced = await window.posApi?.getLastSyncedInvoice({
                branch_code: userDetails.branchCode,
                terminal_code: userDetails.terminalCode,
                cashier_id: userDetails.userId,
                fy_code: userDetails.fyCode,
                isB2B: isB2B,
                doc_type: isB2B ? 2 : 1,
              });
              if (lastSynced) {
                if (lastSynced.current_number !== undefined) {
                  syncedNum = parseInt(lastSynced.current_number, 10) || 0;
                } else if (lastSynced.bill_no) {
                  if (lastSynced.bill_no.includes("-")) {
                    syncedNum =
                      parseInt(lastSynced.bill_no.split("-")[1], 10) || 0;
                  } else if (lastSynced.bill_no.length >= 6) {
                    syncedNum = parseInt(lastSynced.bill_no.slice(-6), 10) || 0;
                  }
                }
              }
            } catch (err) {}

            setInvoiceCounter((prev) => Math.max(prev + 1, syncedNum + 1));
            setLastBill(billData); // Optimistic update
            setSelectedCustomer?.(null);

            if (window.posApi) {
              window.posApi.triggerBackgroundSync(userDetails.fyCode);
            }

            if (isB2B || isSaleReturn) {
              navigate("/");
            }
            return true;
          } else {
            toast.error("Error saving bill: " + res.message);
            return false;
          }
        } catch (e) {
          toast.error("Error saving bill");
          return false;
        }
      } finally {
        setIsSavingBill(false);
      }
    },
    [
      isSavingBill,
      generateInvoiceNumber,
      userDetails,
      totals,
      cart,
      handlePrintReceipt,
      clearCart,
      setSearchTerm,
      selectedCustomer,
      isB2B,
      branchInfo,
      customerKeyword,
      invoiceCounter,
      printBillData,
      setInvoiceCounter,
      setLastBill,
      setSelectedCustomer,
      setCustomerKeyword,
      appliedCoupon,
      post,
      isSaleReturn,
      navigate,
    ],
  );

  return {
    isSavingBill,
    handleSaveBill,
    handleHoldSale,
    handleNewSale,
    handleFetchHeldSales,
    handleResumeHeldSale,
    handlePrintReceipt,
    handleShowTransactions,
    handleReprint,
    handleReprintBill,
    generateInvoiceNumber,
    transactions,
    setTransactions,
    showTransactions,
    setShowTransactions,
    heldSales,
    showHeldSales,
    setShowHeldSales,
    showHoldNoteModal,
    setShowHoldNoteModal,
    invoiceCounter,
    setInvoiceCounter,
    lastBill,
    printBillData,
    isInvoiceLoading,
    showReprintModal,
    setShowReprintModal,
    reprintTransactions,
    handleShowHeldSales,
    isReprinting,
    reprintingBillNo,
  };
}
