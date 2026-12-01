import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import SettingsModal from "../../components/modals/SettingsModal";
import ProductSelectionModal from "../../components/modals/ProductSelectionModal";
import PosShortcutsModal from "../../components/modals/PosShortcutsModal";
import Calculator from "../../components/calculator/Calculator";
import { usePosLogic } from "../../hooks/usePosLogic";
import TransactionsModal from "../../components/modals/TransactionsModal";
import HeldSalesModal from "../../components/modals/HoldSalesModal";
import HoldNoteModal from "../../components/modals/HoldNoteModal";
import ReprintModal from "../../components/modals/ReprintModal";
import toast, { Toaster } from "react-hot-toast";
import ClassicPOSLayout from "../../components/classicTheme/ClassicPOSLayout";
import CustomerFacingDisplay from "../../components/defaultTheme/CustomerFacingDisplay";
import CustomerModal from "../../components/modals/CustomerModal";
import EndDayModal from "../../components/modals/EndDayModal";
import SaleReturnHistoryModal from "./modals/SaleReturnHistoryModal";
import { PosProvider } from "../../core/context/PosContext";

interface SaleReturnScreenProps {
  onLogout?: () => void;
}

export default function SaleReturnScreen({ onLogout }: SaleReturnScreenProps) {
  const posLogic = usePosLogic(onLogout, { isSaleReturn: true });

  const [uiVariant, setUiVariant] = useState("classic");
  const [printFormat, setPrintFormat] = useState("print1");
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [customerModalMode, setCustomerModalMode] = useState<"add" | "update">(
    "add",
  );
  const [showEndDayModal, setShowEndDayModal] = useState(false);
  const [activeSession, setActiveSession] = useState<any>(null);
  const [pendingTxCount, setPendingTxCount] = useState(0);

  // Modal for Sale Return History API search
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [searchCodeForReturn, setSearchCodeForReturn] = useState("");

  const isAnyModalOpen =
    posLogic.isInvoiceLoading ||
    posLogic.searchResults.length > 0 ||
    posLogic.showTransactions ||
    posLogic.showHoldNoteModal ||
    posLogic.showHeldSales ||
    posLogic.showReprintModal ||
    posLogic.showShortcuts ||
    posLogic.showCalculator ||
    showSettingsModal ||
    showCustomerModal ||
    showReturnModal ||
    !!posLogic.itemToDelete ||
    showEndDayModal;

  useEffect(() => {
    if (!isAnyModalOpen) {
      const timer = setTimeout(() => {
        posLogic.scanInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isAnyModalOpen, posLogic.scanInputRef]);

  // Intercept main search scan in Sale Return mode
  const handleCustomScan = (
    e:
      | React.KeyboardEvent<HTMLInputElement>
      | { key: string; target: { value: string } },
  ) => {
    if (e.key === "Enter") {
      if (typeof (e as any).preventDefault === "function") {
        (e as any).preventDefault();
      }
      const target = (e as any).target;
      const val = target?.value || posLogic.searchTerm;
      const trimmed = (val || "").trim();
      if (!trimmed) {
        toast.error("Please enter item code or invoice no to search!");
        return;
      }
      if (trimmed.length < 4) {
        toast.error("Please enter at least 4 characters to search!");
        return;
      }
      // DO NOT search local DB. Open API search modal instead.
      setSearchCodeForReturn(trimmed);
      setShowReturnModal(true);
    }
  };

  const handleAddReturnItems = (selectedItems: any[]) => {
    if (!selectedItems || selectedItems.length === 0) return;

    selectedItems.forEach((item) => {
      const invNo = item.invoice_no || item.invoiceNo || item.invoice || item.bill_no || "";
      const invDate = item.created_at || item.invoiceDate || item.invoice_date || item.date || "";

      const returnCartItem = {
        id: `ret-${invNo || "INV"}-${item.itemCode || item.item_code}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        itemCode: item.itemCode || item.item_code || "",
        itemName: item.itemName || item.item_name || item.itemCode || "Returned Item",
        price: Number(item.rate || item.price || 0),
        Lot_MRP: Number(item.rate || item.price || 0),
        qty: Number(item.qty || 1),
        stock: Number(item.qty || 1),
        Stock_Qty: Number(item.qty || 1),
        discount: Number(item.disc || item.discount || 0),
        tax: Number(item.tax || 0),
        taxRate: Number(item.tax || 0),
        hsn_code: item.hsn_code || "",
        invoice_no: invNo,
        invoiceNo: invNo,
        created_at: invDate,
        invoiceDate: invDate,
        printDesc:
          item.printDesc ||
          item.print_desc ||
          (invNo ? `Inv: ${invNo}` : ""),
      };

      posLogic.addToCart(returnCartItem);
    });

    posLogic.setSearchTerm("");
    toast.success(`${selectedItems.length} item(s) added to return cart.`);
  };

  const handleEndDayClick = async () => {
    try {
      const branchCode = posLogic.userDetails.branchCode;
      const terminalCode = posLogic.userDetails.terminalCode;
      const fyCode = posLogic.userDetails.fyCode;

      const reqData = { branch_code: branchCode, terminal_code: terminalCode };
      const res = (window as any).electron?.ipcRenderer?.invoke
        ? await (window as any).electron.ipcRenderer.invoke(
            "get-active-terminal-session",
            reqData,
          )
        : await (window as any).posApi?.getActiveTerminalSession?.(reqData);

      if (res?.success && res?.session) {
        setActiveSession(res.session);
        if (window.posApi && (window.posApi as any).getPendingSyncCount) {
          const count = await (window.posApi as any).getPendingSyncCount(
            fyCode,
            { strictlyPending: false, excludeFailed: false },
          );
          setPendingTxCount(count);
        }
        setShowEndDayModal(true);
      } else {
        toast.error("No active session found. Please start the day first.");
      }
    } catch (e) {
      console.error("Failed to check active session for End Day", e);
      toast.error("Failed to check active session.");
    }
  };

  const handleEndDay = async (closingData: any) => {
    try {
      if (!activeSession) {
        toast.error("No active session found.");
        return;
      }

      const totalClosing =
        closingData.cash_amount +
        closingData.card_amount +
        closingData.upi_amount;
      const totalExpected =
        closingData.cash_expected +
        closingData.card_expected +
        closingData.upi_expected;

      const reqData = {
        ...closingData,
        closing_amount: totalClosing,
        expected_amount: totalExpected,
        difference: totalClosing - totalExpected,
        terminal_id: activeSession.terminal_id,
        shift_id: activeSession.shift_id,
      };

      const res = (window as any).electron?.ipcRenderer?.invoke
        ? await (window as any).electron.ipcRenderer.invoke(
            "close-terminal-session",
            { id: activeSession.id, data: reqData },
          )
        : await (window as any).posApi?.closeTerminalSession?.(
            activeSession.id,
            reqData,
          );

      if (res?.success) {
        setShowEndDayModal(false);
        toast.success("Day ended successfully!");
        setActiveSession(null);
        if (onLogout) {
          onLogout();
        }
      } else {
        toast.error("Failed to end day: " + (res?.error || "Unknown error"));
      }
    } catch (err: any) {
      toast.error("Failed to end day: " + err.message);
    }
  };

  const handleSyncStock = async () => {
    const posApi = (window as any).posApi;
    if (posApi && posApi.syncStock) {
      const toastId = toast.loading("Syncing stock...");
      try {
        const res = await posApi.syncStock(posLogic.userDetails.branchCode, true);
        if (res && (res.status === "error" || res.success === false)) {
          toast.error("Failed to sync stock: " + (res.message || "Unknown error"), { id: toastId });
          return;
        }
        toast.success("Stock synced successfully!", { id: toastId });
      } catch (error: any) {
        toast.error("Failed to sync stock: " + error.message, { id: toastId });
      }
    }
  };

  const handleCustomerSave = (data: any) => {
    const customer = data?.data || data;
    if (customer) {
      posLogic.setSelectedCustomer(customer);
      posLogic.setCustomerKeyword(customer.name || customer.mobile || "");
    }
  };

  // Custom posLogic value with overridden handleScan
  const customPosLogic: any = {
    ...posLogic,
    handleScan: handleCustomScan,
    searchProduct: () => {
      const trimmed = posLogic.searchTerm?.trim();
      if (!trimmed) {
        toast.error("Please enter item code or invoice no to search!");
        return;
      }
      if (trimmed.length < 4) {
        toast.error("Please enter at least 4 characters to search!");
        return;
      }
      setSearchCodeForReturn(trimmed);
      setShowReturnModal(true);
    },
  };

  return (
    <PosProvider value={customPosLogic}>
      {posLogic.isInvoiceLoading && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/70">
          <div className="bg-white px-8 py-6 rounded-2xl shadow-2xl flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <div className="text-center">
              <div className="text-base font-bold text-slate-800">
                Initializing POS
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">
                Loading Sale Return...
              </div>
            </div>
          </div>
        </div>
      )}

      <Toaster
        position="top-center"
        containerStyle={{
          top: "50%",
          bottom: "auto",
          transform: "translateY(-50%)",
        }}
        toastOptions={{
          style: {
            maxWidth: "500px",
            wordBreak: "break-word",
          },
        }}
      />

      <ClassicPOSLayout
        uiVariant={uiVariant}
        changeUIVariant={setUiVariant}
        printFormat={printFormat}
        changePrintFormat={setPrintFormat}
        onAddNewCustomer={() => {
          setCustomerModalMode("add");
          setShowCustomerModal(true);
        }}
        onEditSelectedCustomer={(data: any) => {
          setCustomerModalMode("update");
          setShowCustomerModal(true);
          posLogic.setSelectedCustomer(data);
        }}
        onSyncStock={handleSyncStock}
        onEndDayClick={handleEndDayClick}
        onLogout={onLogout}
        isSaleReturn={true}
      />

      {/* Sale Return History Search Modal */}
      <SaleReturnHistoryModal
        show={showReturnModal}
        onClose={() => setShowReturnModal(false)}
        initialSearchCode={searchCodeForReturn}
        onAddReturn={handleAddReturnItems}
        branchCode={posLogic.userDetails.branchCode}
        fyCode={posLogic.userDetails.fyCode}
      />

      {/* Shared Modals */}
      <ProductSelectionModal
        show={posLogic.searchResults.length > 0}
        products={posLogic.searchResults}
        theme={posLogic.theme}
        onClose={posLogic.handleCloseSearchResults}
        onSelect={posLogic.handleProductSelect}
      />

      <TransactionsModal
        show={posLogic.showTransactions}
        onClose={() => posLogic.setShowTransactions(false)}
        transactions={posLogic.transactions}
        theme={posLogic.theme}
        onSync={posLogic.handleSyncTransaction as any}
        onRefresh={posLogic.handleShowTransactions}
        mode={posLogic.transactionMode}
      />

      <HoldNoteModal
        show={posLogic.showHoldNoteModal}
        onClose={() => posLogic.setShowHoldNoteModal(false)}
        onConfirm={(note) => {
          posLogic.handleHoldSale(note);
          posLogic.setShowHoldNoteModal(false);
        }}
        theme={posLogic.theme}
      />

      <HeldSalesModal
        show={posLogic.showHeldSales}
        onClose={() => posLogic.setShowHeldSales(false)}
        heldSales={posLogic.heldSales}
        onResume={(sale) => {
          posLogic.handleResumeHeldSale(sale);
          posLogic.setShowHeldSales(false);
        }}
        theme={posLogic.theme}
      />

      <ReprintModal
        show={posLogic.showReprintModal}
        onClose={() => posLogic.setShowReprintModal(false)}
        transactions={posLogic.reprintTransactions}
        theme={posLogic.theme}
        onPrint={posLogic.handleReprintBill}
        isPrinting={posLogic.isReprinting}
        reprintingBillNo={posLogic.reprintingBillNo}
      />

      <PosShortcutsModal
        show={posLogic.showShortcuts}
        onClose={posLogic.handleCloseShortcuts}
      />

      <Calculator
        show={posLogic.showCalculator}
        onClose={posLogic.handleCloseCalculator}
      />

      <SettingsModal
        show={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        uiVariant={uiVariant}
        changeUIVariant={setUiVariant}
        printFormat={printFormat}
        changePrintFormat={setPrintFormat}
        returnFocusRef={posLogic.scanInputRef as React.RefObject<HTMLElement>}
      />

      {showCustomerModal && (
        <CustomerModal
          mode={customerModalMode}
          selectedCustomer={posLogic.selectedCustomer}
          onClose={() => setShowCustomerModal(false)}
          onSave={handleCustomerSave}
          scanRef={posLogic.scanInputRef}
        />
      )}

      <EndDayModal
        isOpen={showEndDayModal}
        userDetails={{
          userName: posLogic.userDetails.userName,
          branchName: posLogic.userDetails.branchName,
          branchCode: posLogic.userDetails.branchCode,
          terminalCode: posLogic.userDetails.terminalCode,
          userId: posLogic.userDetails.userId,
          fyCode: posLogic.userDetails.fyCode,
        }}
        activeSession={activeSession}
        pendingTxCount={pendingTxCount}
        onEndDay={handleEndDay}
        onClose={() => setShowEndDayModal(false)}
      />

      {posLogic.customerWindow &&
        createPortal(
          <CustomerFacingDisplay
            cart={posLogic.cart}
            totals={{
              totalQty: posLogic.totalQty,
              grandTotal: posLogic.grandTotal,
              totalDiscount: posLogic.totalDiscount,
              taxableValue: posLogic.taxableValue,
              totalTax: posLogic.totalTax,
            }}
            theme={posLogic.theme}
          />,
          posLogic.customerWindow.document.body,
        )}
    </PosProvider>
  );
}
