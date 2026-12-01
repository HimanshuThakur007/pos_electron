import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { usePosCart } from "./usePosCart";
import { type CartItem } from "../core/utils/posUtils";
import { usePosSearch } from "./usePosSearch";
import { usePosBilling } from "./usePosBilling";
import { usePosKeyboard } from "./usePosKeyboard";
import { useUserDetails } from "./useUserDetails";
import { useSystemState } from "./useSystemState";
import { useCustomerDisplay } from "./useCustomerDisplay";
import { useAuth } from "../core/context/AuthContext";
import { showDialog } from "../components/common/GlobalAlert";
import { useCouponLogic } from "./useCouponLogic";

interface PosLogicOptions {
  isB2B?: boolean;
  isSaleReturn?: boolean;
}

export function usePosLogic(onLogout?: () => void, options?: PosLogicOptions) {
  const isB2B = options?.isB2B || false;
  const isSaleReturn = options?.isSaleReturn || false;

  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [transactionMode, setTransactionMode] = useState<string | undefined>();
  const [itemToDelete, setItemToDelete] = useState<CartItem | null>(null);

  const scanInputRef = useRef<HTMLInputElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerKeyword, setCustomerKeyword] = useState("");

  const { userDetails, branchInfo } = useUserDetails();
  const {
    customerWindow,
    openCustomerDisplay,
    closeCustomerDisplay,
    toggleCustomerDisplay,
  } = useCustomerDisplay();
  const { isServerOnline, isNetworkOnline } = useAuth();
  const {
    theme,
    toggleTheme,
    syncStatus,
    syncMetrics,
    manualMode,
    setManualMode,
    currentTime,
    handleLogout,
    handleSyncTransaction,
  } = useSystemState(userDetails.fyCode, onLogout);

  const isOnline = isServerOnline;

  const {
    cart: baseCart,
    setCart,
    selectedIndex,
    setSelectedIndex,
    addToCart,
    removeFromCart,
    clearCart: originalClearCart,
    updateQty,
    handleQtyChange,
    handleQtyBlur,
    totals: originalTotals,
    tableFocusTrigger,
    setTableFocusTrigger,
    qtyFocusTrigger,
    setQtyFocusTrigger,
  } = usePosCart(scanInputRef, userDetails);

  const { appliedCoupon, handleApplyCoupon, handleRemoveCoupon, clearCoupon } =
    useCouponLogic(baseCart, userDetails.branchCode);

  const clearCart = useCallback(() => {
    originalClearCart();
    clearCoupon();
  }, [originalClearCart, clearCoupon]);

  const couponDiscountAmount = appliedCoupon?.amount || 0;

  const { cart, totals } = useMemo(() => {
    if (baseCart.length === 0) {
      return { cart: baseCart, totals: originalTotals };
    }

    let remainingCoupon = couponDiscountAmount;

    const newCart = baseCart.map((item) => {
      const itemValue = (item.price - item.discount) * item.qty;
      let itemCouponDiscount = 0;

      if (remainingCoupon > 0 && itemValue > 0) {
        itemCouponDiscount = Math.min(remainingCoupon, itemValue);
        remainingCoupon -= itemCouponDiscount;
      }

      const perUnitCouponDiscount = itemCouponDiscount / item.qty;

      return {
        ...item,
        discount: item.discount + perUnitCouponDiscount,
        couponDiscount: perUnitCouponDiscount,
        lineTotalDiscount: (item.discount + perUnitCouponDiscount) * item.qty,
        lineCouponDiscount: itemCouponDiscount,
      };
    });

    const activeCustomer = selectedCustomer || userDetails;
    const custObj = Array.isArray(activeCustomer)
      ? activeCustomer[0]
      : activeCustomer;
    const custGstin = isB2B ? custObj?.gstin || customerKeyword || "" : "";
    const branchGstin = branchInfo?.gstin || "";
    let taxRegion = "CGST/SGST";
    if (isB2B && custGstin && branchGstin) {
      if (custGstin.substring(0, 2) !== branchGstin.substring(0, 2)) {
        taxRegion = "IGST";
      }
    }

    let totalQty = 0;
    let grossAmount = 0;
    let totalDiscount = 0;
    let taxableValue = 0;
    let totalTax = 0;
    let totalCGST = 0;
    let totalSGST = 0;
    let totalIGST = 0;

    const enrichedCart = newCart.map((item) => {
      const schemeDiscount =
        (item.discount - (item.couponDiscount || 0)) * item.qty;
      const preCouponLineTotal = item.price * item.qty - schemeDiscount;
      const taxRate = item.tax || 0;
      const roundedTaxable = Number(
        (preCouponLineTotal / (1 + taxRate / 100)).toFixed(2),
      );
      const itemGST = Number((preCouponLineTotal - roundedTaxable).toFixed(2));

      let cgst = 0;
      let sgst = 0;
      let igst = 0;
      let roundedTax = 0;

      if (taxRegion === "IGST") {
        igst = itemGST;
        roundedTax = igst;
      } else {
        cgst = Number((itemGST / 2).toFixed(2));
        sgst = Number((itemGST / 2).toFixed(2));
        roundedTax = itemGST;
      }

      totalQty += item.qty;
      grossAmount += item.price * item.qty;
      totalDiscount += item.discount * item.qty;
      taxableValue += roundedTaxable;
      totalTax += roundedTax;
      totalCGST += cgst;
      totalSGST += sgst;
      totalIGST += igst;

      return {
        ...item,
        taxable_amount: roundedTaxable,
        tax_amount: roundedTax,
        cgst,
        sgst,
        igst,
      };
    });

    const finalTaxable = Number(taxableValue.toFixed(2));
    const finalTax = Number(totalTax.toFixed(2));
    const finalCGST = Number(totalCGST.toFixed(2));
    const finalSGST = Number(totalSGST.toFixed(2));
    const finalIGST = Number(totalIGST.toFixed(2));

    const invoiceTotal = Number((finalTaxable + finalTax).toFixed(2));

    const sumOfLineSubtotals = enrichedCart.reduce(
      (acc, item) => acc + (item.price - item.discount) * item.qty,
      0,
    );

    const unroundedFinalTotal = Number((sumOfLineSubtotals - couponDiscountAmount).toFixed(2));
    const roundedGrandTotal = Math.round(unroundedFinalTotal);
    const roundOff = Number(
      (roundedGrandTotal - (invoiceTotal - couponDiscountAmount)).toFixed(2),
    );

    console.log("roundedGrandTotal", roundedGrandTotal, "roundOff", roundOff);
    return {
      cart: enrichedCart,
      totals: {
        ...originalTotals,
        totalQty,
        grossAmount: Number(grossAmount.toFixed(2)),
        totalDiscount: Number(totalDiscount.toFixed(2)),
        taxableValue: finalTaxable,
        totalTax: finalTax,
        totalCGST: finalCGST,
        totalSGST: finalSGST,
        totalIGST: finalIGST,
        grandTotal: unroundedFinalTotal,
        roundedGrandTotal,
        unroundedFinalTotal,
        roundOff,
      },
    };
  }, [
    baseCart,
    originalTotals,
    couponDiscountAmount,
    selectedCustomer,
    customerKeyword,
    branchInfo,
    isB2B,
    userDetails,
  ]);

  const lastAddedItemCode = useRef<string | null>(null);

  const {
    searchTerm,
    setSearchTerm,
    searchResults,
    setSearchResults,
    loading,
    searchProduct,
    handleScan,
    handleProductSelect,
    handleCloseSearchResults,
  } = usePosSearch((product) => {
    lastAddedItemCode.current = product.itemCode;
    addToCart(product);
  }, scanInputRef);

  const {
    isSavingBill,
    handleSaveBill,
    handleHoldSale,
    handleNewSale,
    handleFetchHeldSales,
    handleResumeHeldSale,
    handlePrintReceipt,
    handleShowTransactions: baseShowTransactions,
    handleReprint,
    handleReprintBill,
    isReprinting,
    reprintingBillNo,
    generateInvoiceNumber,
    transactions,
    showTransactions,
    setShowTransactions,
    heldSales,
    showHeldSales,
    setShowHeldSales,
    showHoldNoteModal,
    setShowHoldNoteModal,
    invoiceCounter,
    lastBill,
    printBillData,
    isInvoiceLoading,
    showReprintModal,
    setShowReprintModal,
    reprintTransactions,
    handleShowHeldSales,
  } = usePosBilling(
    cart,
    totals,
    userDetails,
    branchInfo,
    clearCart,
    setSearchTerm,
    setCart,
    scanInputRef,
    selectedCustomer,
    setSelectedCustomer,
    setCustomerKeyword,
    isB2B,
    customerKeyword,
    appliedCoupon,
    isSaleReturn,
  );

  const handleShowTransactions = useCallback(
    (filter?: string) => {
      setTransactionMode(filter);
      baseShowTransactions(filter);
    },
    [baseShowTransactions],
  );

  useEffect(() => {
    scanInputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (lastAddedItemCode.current) {
      const newIndex = cart.findIndex(
        (item) => item.itemCode === lastAddedItemCode.current,
      );
      if (newIndex > -1) {
        setSelectedIndex(newIndex);
      }
      lastAddedItemCode.current = null;
    }
  }, [cart, setSelectedIndex]);

  const handleCloseShortcuts = useCallback(() => setShowShortcuts(false), []);
  const handleCloseCalculator = useCallback(() => setShowCalculator(false), []);
  const handleOpenPayment = useCallback(() => {
    window.dispatchEvent(new CustomEvent("openPaymentModal"));
  }, []);

  // --- Keyboard Shortcuts ---

  usePosKeyboard({
    cart,
    selectedIndex,
    setSelectedIndex,
    updateQty,
    removeFromCart,
    clearCart,
    totals,
    handleSaveBill,
    selectedCustomer,
    searchResults,
    setSearchResults,
    scanInputRef,
    showCalculator,
    setShowCalculator,
    showShortcuts,
    setShowShortcuts,
    showTransactions,
    setShowTransactions,
    showHeldSales,
    setShowHeldSales,
    showHoldNoteModal,
    setShowHoldNoteModal,
    handleShowHeldSales,
    handleReprint,
    handleLogout,
    setTableFocusTrigger,
    setQtyFocusTrigger,
    setItemToDelete,
    handleOpenPayment,
  });

  // Automatically trigger the Global Alert confirmation when an item is targeted for deletion
  useEffect(() => {
    if (itemToDelete) {
      showDialog(
        `Are you sure you want to remove "${itemToDelete.itemName}" from the cart?`,
        "warning",
        "Confirm Deletion",
        () => setItemToDelete(null), // Triggers on Cancel or Escape
        () => {
          removeFromCart(itemToDelete.id);
          setItemToDelete(null);
        }, // Triggers on Confirm or Enter
        "Delete Item",
        "Cancel",
      );
    }
  }, [itemToDelete, removeFromCart]);

  return {
    searchTerm,
    setSearchTerm,
    cart,
    searchResults,
    setSearchResults,
    theme,
    showShortcuts,
    setShowShortcuts,
    showCalculator,
    setShowCalculator,
    loading,
    scanInputRef,
    userDetails,
    currentTime,
    toggleTheme,
    addToCart,
    removeFromCart,
    clearCart,
    updateQty,
    handleQtyChange,
    handleQtyBlur,
    searchProduct,
    handleScan,
    selectedIndex,
    setSelectedIndex,
    tableFocusTrigger,
    qtyFocusTrigger,
    isOnline,
    isServerOnline,
    isNetworkOnline,
    syncStatus,
    syncMetrics,
    netOffline: !isOnline,
    manualMode,
    setManualMode,
    customerWindow,
    showReprintModal,
    setShowReprintModal,
    receiptRef,
    branchInfo,
    invoiceCounter,
    lastBill,
    handleProductSelect,
    handleCloseSearchResults,
    handleCloseShortcuts,
    handleCloseCalculator,
    openCustomerDisplay,
    closeCustomerDisplay,
    toggleCustomerDisplay,
    handleReprint,
    handleReprintBill,
    isReprinting,
    reprintingBillNo,
    reprintTransactions,
    handlePrintReceipt,
    showTransactions,
    setShowTransactions,
    transactions,
    handleSyncTransaction,
    handleShowTransactions,
    transactionMode,
    isSavingBill,
    generateInvoiceNumber,
    isInvoiceLoading,
    handleSaveBill,
    handleHoldSale,
    handleNewSale,
    handleFetchHeldSales,
    handleResumeHeldSale,
    heldSales,
    showHeldSales,
    setShowHeldSales,
    handleShowHeldSales,
    showHoldNoteModal,
    setShowHoldNoteModal,
    printBillData,
    selectedCustomer,
    setSelectedCustomer,
    customerKeyword,
    setCustomerKeyword,
    itemToDelete,
    setItemToDelete,
    onLogout: handleLogout,
    appliedCoupon,
    handleApplyCoupon,
    handleRemoveCoupon,
    ...totals,
  };
}
