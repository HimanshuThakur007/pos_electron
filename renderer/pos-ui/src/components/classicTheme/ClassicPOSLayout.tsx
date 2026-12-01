import React, { useState, useMemo, useEffect, useContext } from "react";
import SettingsModal from "../modals/SettingsModal";
import ClassicPOSHeader from "./ClassicPOSHeader";
import ClassicCartArea from "./ClassicCartArea";
import ClassicRightPanel from "./ClassicRightPanel";
import ClassicLastBillFooter from "./ClassicLastBillFooter";
import ClassicPaymentModal from "../modals/ClassicPaymentModal";
import ClassicQuickActionsPanel from "./ClassicQuickActionsPanel";
import {
  Plus,
  Timer,
  ShoppingCart,
  Printer,
  Calendar,
  Calculator,
  Grid,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { usePosContext } from "../../core/context/PosContext";
import { HeaderPropsContext } from "../../core/context/HeaderContext";
import { useGiftVoucher } from "../../hooks/useGiftVoucher";

export interface PosUserDetails {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  [key: string]: any;
}

export interface PosCartItem {
  id: string;
  itemCode: string;
  itemName: string;
  printDesc?: string;
  qty: number;
  stock: number;
  price: number;
  discount: number;
  tax: number;
  scheme?: any;
  scheme_group?: string;
  _scheme?: boolean;
  manualDiscount?: number;
  missingQualifyingAmount?: number;
  schm_type?: string | number;
  schm_camp_grp?: string;
  group_name?: string;
  appliedQty?: number;
  hsn_code?: string;
  offer_type?: string | number | null;
  offerType?: string | number | null;
  invoice_no?: string;
  invoiceNo?: string;
  created_at?: string;
  invoiceDate?: string;
}

export interface PosLastBill {
  bill_no: string;
  created_at: string;
  grand_total: number;
  total_qty: number;
  amount_received: number;
  payment_mode: string;
  [key: string]: any;
}

interface ClassicPOSLayoutProps {
  uiVariant: string;
  changeUIVariant: (variant: string) => void;
  printFormat?: string;
  changePrintFormat?: (format: string) => void;
  onAddNewCustomer?: () => void;
  // onEditSelectedCustomer?: () => void;
  onEditSelectedCustomer?: (data: any) => void;
  onSyncStock?: () => void;
  isB2B?: boolean;
  isSaleReturn?: boolean;
  onChangeGST?: () => void;
  onEndDayClick?: () => void;
  onLogout?: () => void;
}

export default function ClassicPOSLayout({
  uiVariant,
  changeUIVariant,
  printFormat,
  changePrintFormat,
  onAddNewCustomer,
  onEditSelectedCustomer,
  onSyncStock,
  isB2B,
  isSaleReturn,
  onChangeGST,
  onEndDayClick,
  onLogout: propOnLogout,
}: ClassicPOSLayoutProps) {
  const posLogic = usePosContext();
  const {
    userDetails,
    // currentTime,
    onLogout: contextOnLogout,
    isOnline,
    syncStatus,
    syncMetrics,
    netOffline,
    manualMode,
    setManualMode,
    cart,
    scanInputRef,
    searchTerm,
    setSearchTerm,
    handleScan,
    // searchProduct,
    updateQty,
    handleQtyChange,
    handleQtyBlur,
    totalQty,
    grossAmount,
    totalDiscount,
    taxableValue,
    totalTax,
    roundedGrandTotal,
    unroundedFinalTotal,
    roundOff,
    totalCGST,
    totalSGST,
    totalIGST,
    handleSaveBill,
    handleNewSale,
    handleReprint,
    handleShowTransactions,
    handleShowHeldSales,
    setShowShortcuts,
    setItemToDelete,
    setShowCalculator,
    setShowHoldNoteModal,
    lastBill,
    qtyFocusTrigger,
    tableFocusTrigger,
    selectedIndex,
    setSelectedIndex,
    selectedCustomer,
    setSelectedCustomer,
    customerKeyword,
    setCustomerKeyword,
    branchInfo,
    generateInvoiceNumber,
    isInvoiceLoading,
    isServerOnline,
    isNetworkOnline,
    openCustomerDisplay,
    toggleCustomerDisplay,
    customerWindow,
    appliedCoupon,
    handleApplyCoupon,
    handleRemoveCoupon,
    isSavingBill,
  } = posLogic;

  const {
    giftVoucher,
    setGiftVoucher,
    gvInput,
    setGvInput,
    isValidatingGv,
    handleValidateGv,
  } = useGiftVoucher();

  const invoiceNumber = generateInvoiceNumber();

  const headerContext = useContext(HeaderPropsContext);
  const netMsg =
    syncStatus === "error"
      ? "Sync Failed"
      : syncStatus === "syncing"
        ? "Syncing..."
        : "";
  const netBackOnline = isOnline && syncStatus === "synced";

  const setHeaderProps = headerContext?.setHeaderProps;
  useEffect(() => {
    if (setHeaderProps) {
      setHeaderProps({
        onOpenSettings: () => setShowSettingsModal(true),
        netOffline,
        isServerOnline,
        isNetworkOnline,
        netMsg,
        netBackOnline,
        manualMode,
        setManualMode,
        isB2B,
        isSaleReturn,
        onEndDayClick,
        syncStatus,
        syncMetrics,
        openCustomerDisplay: toggleCustomerDisplay || openCustomerDisplay,
        displayWindow: !!customerWindow,
      });
    }
    return () => {
      setHeaderProps?.({});
    };
  }, [
    setHeaderProps,
    netOffline,
    isServerOnline,
    isNetworkOnline,
    netMsg,
    netBackOnline,
    manualMode,
    setManualMode,
    isB2B,
    isSaleReturn,
    onEndDayClick,
    syncStatus,
    syncMetrics,
    openCustomerDisplay,
    customerWindow,
  ]);

  // --- Local State for Classic UI ---
  const [leftCollapsed, setLeftCollapsed] = useState(true);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [tenderMode, setTenderMode] = useState("cash");
  const [amountReceived, setAmountReceived] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    if (!showPaymentModal && !showSettingsModal && !isInvoiceLoading) {
      const timer = setTimeout(() => scanInputRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
  }, [showPaymentModal, showSettingsModal, isInvoiceLoading, scanInputRef]);

  useEffect(() => {
    const handleOpenPayment = () => {
      // Reset GV state when payment modal is opened for a new transaction
      if (giftVoucher) {
        setGiftVoucher(null);
        setGvInput("");
      }
      setTenderMode("cash"); // Default to cash
      setShowPaymentModal(true);
    };
    window.addEventListener(
      "openPaymentModal",
      handleOpenPayment as EventListener,
    );
    return () =>
      window.removeEventListener(
        "openPaymentModal",
        handleOpenPayment as EventListener,
      );
  }, []);

  const isMac = useMemo(
    () => navigator.userAgent.toUpperCase().indexOf("MAC") >= 0,
    [],
  );

  // --- Data Mapping ---

  // Map modern cart items to ClassicCartItem interface
  const classicCart = useMemo(() => {
    console.log("Mapping cart items for Classic UI:", cart);
    return cart.map((item: any) => ({
      _rowId: item.id,
      item_code: item.itemCode,
      item_name: item.itemName,
      printDesc: item.printDesc,
      qty: item.qty,
      saleable_qty: item.stock,
      rate: item.price,
      mrp: item.price,
      discount: item.discount,
      tax: item.tax,
      subtotal: (item.price - item.discount) * item.qty,
      total: (item.price - item.discount) * item.qty,
      scheme: item.scheme,
      scheme_group: item.scheme_group,
      _scheme: item._scheme,
      manualDiscount: item.manualDiscount,
      missingQualifyingAmount: item.missingQualifyingAmount,
      schm_type: item.schm_type,
      schm_camp_grp: item.schm_camp_grp,
      group_name: item.group_name,
      offer_type: item.offer_type || item.offerType || null,
      offerType: item.offerType || item.offer_type || null,
      appliedQty: item.appliedQty,
      hsn_code: item.hsn_code,
      invoice_no: (item as any).invoice_no || (item as any).invoiceNo || "",
      invoiceNo: (item as any).invoiceNo || (item as any).invoice_no || "",
      created_at: (item as any).created_at || (item as any).invoiceDate || "",
      invoiceDate: (item as any).invoiceDate || (item as any).created_at || "",
    }));
  }, [cart]);
  // console.log("classicCart", classicCart);
  // Map Classic callbacks to modern logic
  const handleRemoveClassic = (id: string) => {
    const itemToDelete = cart.find((c: any) => c.id === id);
    if (itemToDelete) {
      setItemToDelete(itemToDelete);
    }
  };

  // Payment Logic

  const onPayNow = async (splitPaymentsOrEvent?: any) => {
    const isArray = Array.isArray(splitPaymentsOrEvent);
    const splitData = isArray ? splitPaymentsOrEvent : undefined;

    // If in split mode but we don't have the explicit split payment array payload, force the modal open
    if (tenderMode === "split" && !isArray) {
      setShowPaymentModal(true);
      return;
    }

    const received = roundedGrandTotal;
    if (
      tenderMode !== "gv" &&
      tenderMode !== "split" &&
      received < roundedGrandTotal
    ) {
      alert("Amount received is less than the bill amount!");
      return;
    }

    let finalTenderMode = isSaleReturn ? "CN" : tenderMode;
    let finalTransactionRef = transactionRef;

    const success = await handleSaveBill(
      finalTenderMode,
      received,
      finalTransactionRef,
      selectedCustomer,
      splitData,
    );
    if (success) {
      setAmountReceived("");
      setTenderMode("cash");
      setTransactionRef("");
      setShowPaymentModal(false);
      setCustomerKeyword?.("");
      setGiftVoucher(null);
      setGvInput("");
    }
  };

  // console.log(
  //   "roundedGrandTotal - roundOff",
  //   roundedGrandTotal,
  //   roundOff.toFixed(2),
  // );

  // Quick Actions
  const quickActions = [
    { label: "New Sale", action: handleNewSale, icon: Plus, shortcut: "F6" },
    {
      label: "Hold Sale",
      action: () => setShowHoldNoteModal(true),
      icon: Timer,
      shortcut: "F2",
    },
    {
      label: "View Hold Bills",
      action: handleShowHeldSales,
      icon: ShoppingCart,
      shortcut: "F4",
    },
    {
      label: "Reprint Bill",
      action: handleReprint,
      icon: Printer,
      shortcut: isMac ? "⌥ R" : "Alt R",
    },
    {
      label: "Today's Sales",
      action: () => handleShowTransactions("today"),
      icon: Calendar,
    },
    {
      label: "Calculator",
      action: () => setShowCalculator(true),
      icon: Calculator,
      shortcut: isMac ? "⌥ K" : "Alt K",
    },
    {
      label: "Shortcuts",
      action: () => setShowShortcuts(true),
      icon: Grid,
      shortcut: "F1",
    },
    {
      label: "Sync Stock",
      action: onSyncStock,
      icon: RefreshCw,
      disabled: true,
    },
    {
      label: "Sync Tracker",
      action: () => handleShowTransactions(),
      icon: TrendingUp,
    },
  ];

  return (
    <div className="h-full flex flex-col bg-slate-100 overflow-hidden font-sans">
      {/* TOP HEADER */}
      <ClassicPOSHeader
        user={userDetails}
        onLogout={propOnLogout || contextOnLogout}
        onOpenSettings={() => setShowSettingsModal(true)}
        netOffline={netOffline}
        isServerOnline={isServerOnline}
        isNetworkOnline={isNetworkOnline}
        netMsg={netMsg}
        netBackOnline={netBackOnline}
        manualMode={manualMode}
        setManualMode={setManualMode}
        isB2B={isB2B}
        isSaleReturn={isSaleReturn}
        onEndDayClick={onEndDayClick}
        syncStatus={syncStatus}
        syncMetrics={syncMetrics}
        openCustomerDisplay={toggleCustomerDisplay || openCustomerDisplay}
        displayWindow={!!customerWindow}
      />

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 min-h-0 grid grid-cols-12 p-2 gap-2">
        {/* LEFT: Quick Actions */}
        <ClassicQuickActionsPanel
          leftActions={quickActions}
          collapsed={leftCollapsed}
          onToggleCollapse={setLeftCollapsed}
        />

        {/* CENTER: Cart */}
        <ClassicCartArea
          leftCollapsed={leftCollapsed}
          posReady={!isInvoiceLoading}
          inputRef={scanInputRef as any}
          barcode={searchTerm}
          setBarcode={setSearchTerm}
          handleScan={handleScan}
          previewInvoice={invoiceNumber}
          cart={classicCart}
          selectedRowIndex={selectedIndex}
          setSelectedRowIndex={setSelectedIndex}
          removeFromCart={handleRemoveClassic}
          updateQty={updateQty}
          handleQtyChange={handleQtyChange}
          handleQtyBlur={handleQtyBlur}
          qtyFocusTrigger={qtyFocusTrigger}
          tableFocusTrigger={tableFocusTrigger}
          isSaleReturn={isSaleReturn}
        />

        {/* RIGHT: Summary & Payment */}
        <ClassicRightPanel
          isSaleReturn={isSaleReturn}
          summary={{
            subtotal: grossAmount,
            discount: totalDiscount,
            taxableValue,
            tax: totalTax,
            grandTotal: roundedGrandTotal,
            qty: totalQty,
            unroundedFinalTotal,
            roundOff,
            totalCGST,
            totalSGST,
            totalIGST,
          }}
          cartItems={cart}
          totalQty={totalQty}
          tenderMode={tenderMode}
          setTenderMode={setTenderMode}
          //   setAmountReceived={setAmountReceived as any}
          onPayNow={onPayNow}
          onOpenPaymentModal={(mode) => {
            setTenderMode(mode);
            setShowPaymentModal(true);
          }}
          onHoldBill={() => setShowHoldNoteModal(true)}
          customerKeyword={customerKeyword}
          setCustomerKeyword={setCustomerKeyword}
          selectedCustomer={selectedCustomer}
          setSelectedCustomer={setSelectedCustomer}
          onAddNewCustomer={onAddNewCustomer}
          onEditSelectedCustomer={onEditSelectedCustomer}
          netOffline={netOffline}
          manualMode={manualMode}
          setManualMode={setManualMode}
          roundOff={roundOff}
          isB2B={isB2B}
          branchInfo={branchInfo}
          onChangeGST={onChangeGST}
          appliedCoupon={appliedCoupon}
          onApplyCoupon={handleApplyCoupon}
          onRemoveCoupon={handleRemoveCoupon}
        />
      </div>

      {/* FOOTER */}
      <ClassicLastBillFooter
        lastBill={
          lastBill
            ? {
                invoice: lastBill.bill_no,
                time: lastBill.time || lastBill.created_at,
                amount: lastBill.grand_total,
                qty: lastBill.total_qty,
                received: lastBill.amount_received,
                change:
                  lastBill.payment_mode === "cash"
                    ? (lastBill.amount_received || 0) -
                      (lastBill.grand_total || 0)
                    : 0,
              }
            : null
        }
        onReprintClick={handleReprint}
      />

      <SettingsModal
        show={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        uiVariant={uiVariant}
        changeUIVariant={changeUIVariant}
        printFormat={printFormat}
        changePrintFormat={changePrintFormat}
        returnFocusRef={scanInputRef as React.RefObject<HTMLElement>}
      />

      <ClassicPaymentModal
        show={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        tenderMode={tenderMode}
        setTenderMode={setTenderMode}
        amountReceived={amountReceived}
        setAmountReceived={setAmountReceived}
        transactionRef={transactionRef}
        setTransactionRef={setTransactionRef}
        grandTotal={roundedGrandTotal}
        giftVoucher={giftVoucher}
        roundOff={roundOff}
        setGiftVoucher={setGiftVoucher}
        gvInput={gvInput}
        setGvInput={setGvInput}
        onValidateGv={handleValidateGv}
        isValidatingGv={isValidatingGv}
        onConfirm={onPayNow}
        isSavingBill={isSavingBill}
        invoiceNo={invoiceNumber}
      />
    </div>
  );
}
