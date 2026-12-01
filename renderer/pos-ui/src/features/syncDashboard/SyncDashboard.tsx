import { useState, useEffect, useMemo, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import DashboardHeader from "./DashboardHeader";
import { type TabType } from "./DashboardTabs";
import SyncSidebar from "./SyncSidebar";
import DataViewer from "./DataViewer";
import { HeaderPropsContext } from "../../core/context/HeaderContext";
import Chatbot from "../../components/common/Chatbot";
import EndDayModal from "../../components/modals/EndDayModal";
import { useSyncDashboardData } from "../../hooks/useSyncDashboardData";
import { useSyncDashboardExport } from "../../hooks/useSyncDashboardExport";
import {
  getColSpan,
  getStockKeys,
  getSchemeKeys,
  filterActiveData,
} from "../../core/utils/syncDashboardUtils";

interface SyncDashboardProps {
  onLogout?: () => void;
}

export default function SyncDashboard({ onLogout }: SyncDashboardProps) {
  const navigate = useNavigate();
  const headerContext = useContext(HeaderPropsContext);

  const [activeTab, setActiveTab] = useState<TabType>("syncActions");

  const branchCode = localStorage.getItem("branch_code") || "";
  const fyCode = localStorage.getItem("fy_code") || "";

  // End Day Modal state
  const [showEndDayModal, setShowEndDayModal] = useState(false);
  const [activeSession, setActiveSession] = useState<any>(null);
  const [pendingTxCount, setPendingTxCount] = useState<number>(0);

  const handleEndDayClick = async () => {
    try {
      const bCode = localStorage.getItem("branch_code") || "";
      const tCode =
        localStorage.getItem("terminal_code") ||
        localStorage.getItem("ofline_terminal") ||
        "A";
      const fCode = localStorage.getItem("fy_code") || "";

      const reqData = { branch_code: bCode, terminal_code: tCode };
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
            fCode,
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
        toast.error(res?.message || "Failed to end day.");
      }
    } catch (e) {
      console.error("Failed to end day", e);
      toast.error("Failed to end day.");
    }
  };

  // Data & Sync hook
  const {
    fullData,
    isLoadingData,
    isSyncing,
    setIsSyncing,
    syncActions,
    handleManualSync,
    setRefreshTrigger,
  } = useSyncDashboardData(activeTab, branchCode, fyCode);

  // Pagination State
  const [paginationState, setPaginationState] = useState<
    Record<TabType, { currentPage: number; limit: number }>
  >({
    syncActions: { currentPage: 1, limit: 15 },
    retailBills: { currentPage: 1, limit: 15 },
    b2bBills: { currentPage: 1, limit: 15 },
    retailSync: { currentPage: 1, limit: 15 },
    b2bSync: { currentPage: 1, limit: 15 },
    invoiceSeries: { currentPage: 1, limit: 15 },
    stocks: { currentPage: 1, limit: 15 },
    schemes: { currentPage: 1, limit: 15 },
    comparisonData: { currentPage: 1, limit: 15 },
    salesReport: { currentPage: 1, limit: 15 },
    testPrint: { currentPage: 1, limit: 15 },
  });

  // Search Terms State & Debounce
  const [searchTerms, setSearchTerms] = useState<Record<TabType, string>>({
    syncActions: "",
    retailBills: "",
    b2bBills: "",
    retailSync: "",
    b2bSync: "",
    invoiceSeries: "",
    stocks: "",
    schemes: "",
    comparisonData: "",
    salesReport: "",
    testPrint: "",
  });
  const [debouncedSearchTerms, setDebouncedSearchTerms] = useState(searchTerms);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerms(searchTerms);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerms]);

  const handlePageChange = (tab: TabType, page: number) => {
    setPaginationState((prev) => ({
      ...prev,
      [tab]: { ...prev[tab], currentPage: page },
    }));
  };

  const handleSearchChange = (tab: TabType, term: string) => {
    setSearchTerms((prev) => ({ ...prev, [tab]: term }));
    handlePageChange(tab, 1);
  };

  const handleLogoutClick = useCallback(async () => {
    if (onLogout) onLogout();
  }, [onLogout]);

  const setHeaderProps = headerContext?.setHeaderProps;
  useEffect(() => {
    if (setHeaderProps) {
      setHeaderProps({});
    }
    return () => {
      setHeaderProps?.({});
    };
  }, [setHeaderProps]);

  // Global Keyboard Shortcuts (F10 for logout, Escape for back to POS)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F10") {
        e.preventDefault();
        handleLogoutClick();
      }
      if (e.key === "Escape" && !document.querySelector('[role="dialog"]')) {
        navigate("/");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate, handleLogoutClick]);

  // Filter Active Data
  const activeData = useMemo(() => {
    return filterActiveData(
      activeTab,
      fullData,
      debouncedSearchTerms[activeTab] || "",
    );
  }, [fullData, debouncedSearchTerms, activeTab]);

  // Export & Reprint Hook
  const { handleExport, handleSecureExport, handleReprint, reprintingBillNo } =
    useSyncDashboardExport(activeTab, activeData, branchCode, fyCode);

  // Active View Calculation (Full activeData returned for Infinite Scroll)
  const activeView = useMemo(() => {
    return { data: activeData, total: activeData.length };
  }, [activeData]);

  const isSearching =
    (searchTerms[activeTab] || "") !== (debouncedSearchTerms[activeTab] || "");

  const colSpan = useMemo(
    () => getColSpan(activeTab, fullData),
    [activeTab, fullData],
  );

  const stockKeys = useMemo(
    () => getStockKeys(activeTab, fullData.stocks),
    [activeTab, fullData.stocks],
  );

  const schemeKeys = useMemo(
    () => getSchemeKeys(activeTab, fullData.schemes),
    [activeTab, fullData.schemes],
  );

  return (
    <div className="h-full bg-slate-50 flex flex-col font-sans overflow-hidden relative">
      <Toaster position="top-center" />
      <DashboardHeader onLogout={onLogout} onEndDayClick={handleEndDayClick} />

      {/* Full Screen Loading Overlay */}
      {isSyncing && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/80">
          <div className="bg-white px-8 py-6 rounded-2xl shadow-lg flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <div className="text-center">
              <div className="text-base font-bold text-slate-800">
                Syncing {isSyncing}...
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">
                Please wait, communicating with server...
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 flex overflow-hidden w-full min-h-0 z-10">
        {/* LEFT NAVIGATION SIDEBAR */}
        <SyncSidebar activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* RIGHT MAIN CONTENT AREA */}
        <div className="flex-1 flex flex-col p-3 overflow-hidden min-w-0">
          {/* DATA VIEWER */}
          <div className="flex-1 bg-white border border-slate-200/80 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.04)] overflow-hidden flex flex-col min-h-0">
            {/* TAB CONTENT */}
            <DataViewer
              activeTab={activeTab}
              syncActionsList={syncActions}
              data={activeView.data}
              total={activeView.total}
              pagination={paginationState[activeTab]}
              onPageChange={(page: number) => handlePageChange(activeTab, page)}
              searchTerm={searchTerms[activeTab]}
              onSearchChange={(e: any) =>
                handleSearchChange(activeTab, e.target.value)
              }
              searchPlaceholder="Search by any column value..."
              onExport={
                activeTab === "stocks" || activeTab === "schemes"
                  ? handleExport
                  : undefined
              }
              onSecureExport={
                activeTab === "retailSync" || activeTab === "b2bSync"
                  ? handleSecureExport
                  : undefined
              }
              isLoading={isLoadingData}
              isSearching={isSearching}
              colSpan={colSpan}
              dynamicKeys={
                activeTab === "stocks"
                  ? stockKeys
                  : activeTab === "comparisonData"
                    ? ["Metric", "Count"]
                    : schemeKeys
              }
              onReprint={handleReprint}
              reprintingBillNo={reprintingBillNo}
              onManualSync={handleManualSync}
              isSyncing={isSyncing}
              onTriggerInvoiceSync={() => {
                if (
                  window.posApi &&
                  (window.posApi as any).triggerInvoiceSync
                ) {
                  setIsSyncing("Invoices");
                  const toastId = toast.loading("Syncing invoices...");
                  (window.posApi as any)
                    .triggerInvoiceSync()
                    .then((res: any) => {
                      if (res && (res.status === "error" || res.success === false)) {
                        toast.error(res.message || "Failed to trigger invoice sync", { id: toastId });
                        return;
                      }
                      toast.success("Invoice sync triggered", { id: toastId });
                      setRefreshTrigger((prev) => prev + 1);
                    })
                    .catch((err: any) =>
                      toast.error(err.message, { id: toastId }),
                    )
                    .finally(() => {
                      setIsSyncing(null);
                    });
                }
              }}
            />
          </div>
        </div>
      </main>
      <EndDayModal
        isOpen={showEndDayModal}
        userDetails={{
          userName: localStorage.getItem("user_name") || "Cashier",
          branchName: localStorage.getItem("branch_name") || "Rohini City Center",
          branchCode: localStorage.getItem("branch_code") || "5003",
          terminalCode:
            localStorage.getItem("terminal_code") ||
            localStorage.getItem("ofline_terminal") ||
            "A",
          userId: localStorage.getItem("user_id") || undefined,
          fyCode: localStorage.getItem("fy_code") || undefined,
        }}
        activeSession={activeSession}
        pendingTxCount={pendingTxCount}
        onEndDay={handleEndDay}
        onClose={() => setShowEndDayModal(false)}
      />
      <Chatbot />
    </div>
  );
}
