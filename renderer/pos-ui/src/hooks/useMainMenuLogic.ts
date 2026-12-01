import { useState, useEffect, useRef, useCallback } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../core/context/AuthContext";
import { showDialog } from "../components/common/GlobalAlert";

export function useMainMenuLogic(onLogoutProp: () => void) {
  const navigate = useNavigate();
  const firstButtonRef = useRef<HTMLButtonElement | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [showGstModal, setShowGstModal] = useState(false);
  const [showStartDayModal, setShowStartDayModal] = useState(false);
  const [showEndDayModal, setShowEndDayModal] = useState(false);
  const [activeSession, setActiveSession] = useState<any>(null);
  const [pendingTxCount, setPendingTxCount] = useState(0);
  const [previousClosing, setPreviousClosing] = useState<number | null>(null);
  const [previousDifference, setPreviousDifference] = useState<number | null>(
    null,
  );
  const [branchName, setBranchName] = useState("");
  const [branchCode, setBranchCode] = useState("");
  const [terminalCode, setTerminalCode] = useState("");
  const [finYear, setFinYear] = useState("");
  const [fyCode, setFyCode] = useState("");
  const [userId, setUserId] = useState("");
  const [userName, setUserName] = useState("");
  const [userRole, setUserRole] = useState("");
  const [forceEndDay, setForceEndDay] = useState(false);
  // const [isDayEndedForToday, setIsDayEndedForToday] = useState(false);
  const [syncStatus, setSyncStatus] = useState({
    items: false,
    stock: false,
    schemes: false,
    branches: false,
  });
  const [bgSyncStatus, setBgSyncStatus] = useState<string>("idle");
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isMasterSyncing, setIsMasterSyncing] = useState<boolean>(false);
  const [masterSyncLabel, setMasterSyncLabel] = useState<string>("");

  useEffect(() => {
    let unsubscribe = () => {};
    if (window.posApi && window.posApi.onSyncStatusChange) {
      unsubscribe = window.posApi.onSyncStatusChange((payload: any) => {
        const status = typeof payload === "string" ? payload : payload?.status;
        if (status) {
          setBgSyncStatus(status);
          setIsSyncing(status === "syncing");
        }
      });
    }
    return () => {
      unsubscribe();
    };
  }, []);

  const { isServerOnline, isNetworkOnline } = useAuth();

  const isSyncActive =
    isSyncing ||
    isMasterSyncing ||
    bgSyncStatus === "syncing" ||
    (isServerOnline && pendingTxCount > 0);

  useEffect(() => {
    setBranchName(localStorage.getItem("branch_name") || "Market99");
    setBranchCode(localStorage.getItem("branch_code") || "");
    setTerminalCode(localStorage.getItem("terminal_code") || "A");
    setFinYear(localStorage.getItem("fin_year") || "");
    setFyCode(localStorage.getItem("fy_code") || "");
    setUserId(localStorage.getItem("user_id") || "0");
    setUserName(localStorage.getItem("user_name") || "Cashier");
    setUserRole(localStorage.getItem("user_role") || "Cashier");
  }, []);

  const handleLogoutClick = useCallback(async () => {
    if (pendingTxCount > 0) {
      showDialog(
        `Cannot log out. ${pendingTxCount} transaction(s) have not been synced.`,
        "error",
        "Logout Restricted",
      );
      return;
    }
    onLogoutProp();
  }, [onLogoutProp, pendingTxCount]);

  // Check if Day Rollover occurred
  useEffect(() => {
    const checkRollover = () => {
      if (activeSession && !showEndDayModal) {
        const openTimeStr =
          activeSession.raw_opened_at ||
          activeSession.opened_at ||
          activeSession.created_at;
        if (openTimeStr) {
          let openDate = new Date();
          if (typeof openTimeStr === "number") {
            openDate = new Date(openTimeStr);
          } else if (typeof openTimeStr === "string") {
            const ddMatch = openTimeStr.match(/^(\d{2})-(\d{2})-(\d{4})/);
            if (ddMatch) {
              openDate = new Date(
                Number(ddMatch[3]),
                Number(ddMatch[2]) - 1,
                Number(ddMatch[1]),
              );
            } else {
              let str = openTimeStr;
              if (str.includes(" ") && !str.includes("T"))
                str = str.replace(" ", "T") + "Z";
              const d = new Date(str);
              if (!isNaN(d.getTime())) openDate = d;
            }
          }
          const today = new Date();
          openDate.setHours(0, 0, 0, 0);
          today.setHours(0, 0, 0, 0);

          if (openDate.getTime() < today.getTime()) {
            setForceEndDay(true);
            setShowEndDayModal(true);
          }
        }
      }
    };

    checkRollover(); // Check immediately when triggered
    const interval = setInterval(checkRollover, 60000); // Poll every minute instead of re-rendering every second
    return () => clearInterval(interval);
  }, [activeSession, showEndDayModal]);

  useEffect(() => {
    const checkSync = async () => {
      const todayStr = new Date().toDateString();
      const currentBranch =
        branchCode || localStorage.getItem("branch_code") || "";
      const stockSync = localStorage.getItem(`last_stock_sync_${currentBranch}`);
      const itemsSync = localStorage.getItem("last_items_sync");
      const schemesSync = localStorage.getItem("last_schemes_sync");
      const branchesSync = localStorage.getItem("last_branches_sync");

      setSyncStatus({
        items: itemsSync === todayStr,
        stock: stockSync === todayStr,
        schemes: schemesSync === todayStr,
        branches: branchesSync === todayStr,
      });

      if (window.posApi && (window.posApi as any).getPendingSyncCount) {
        try {
          const currentFyCode =
            fyCode || localStorage.getItem("fy_code") || "";
          const count = await (window.posApi as any).getPendingSyncCount(
            currentFyCode,
            {
              strictlyPending: false,
              excludeFailed: false,
            },
          );
          setPendingTxCount(count);
        } catch (error) {
          console.error("Failed to get pending tx count:", error);
        }
      }
    };
    checkSync();
    const interval = setInterval(checkSync, 5000); // Check every 5 seconds
    return () => clearInterval(interval);
  }, [branchCode, fyCode]);

  // Automatically trigger sync processes when the system comes online
  useEffect(() => {
    if (isServerOnline) {
      const currentBranch =
        branchCode || localStorage.getItem("branch_code") || "";
      const currentFy = fyCode || localStorage.getItem("fy_code") || "";
      const todayStr = new Date().toDateString();

      const triggerOnlineSyncs = async () => {
        try {
          const posApi = (window as any).posApi;

          // Check if active session is open from previous day before auto-syncing stock
          const reqData = {
            branch_code: currentBranch,
            terminal_code: terminalCode || "A",
          };
          const sessionRes = (window as any).electron?.ipcRenderer?.invoke
            ? await (window as any).electron.ipcRenderer.invoke(
                "get-active-terminal-session",
                reqData,
              )
            : await (window as any).posApi?.getActiveTerminalSession?.(reqData);

          const isPrevDayPending =
            sessionRes?.session?.status?.toLowerCase() === "open" &&
            sessionRes?.session?.isPreviousDay === true;

          // Auto-sync stock if not synced today and day end of previous day is not pending
          const stockSync = localStorage.getItem(
            `last_stock_sync_${currentBranch}`,
          );
          if (
            currentBranch &&
            stockSync !== todayStr &&
            posApi?.syncStock &&
            !isPrevDayPending
          ) {
            setIsMasterSyncing(true);
            setMasterSyncLabel("Syncing Stock Data...");
            await posApi.syncStock(currentBranch, true);
            localStorage.setItem(
              `last_stock_sync_${currentBranch}`,
              todayStr,
            );
          }

          // Auto-sync items if not synced today
          const itemsSync = localStorage.getItem("last_items_sync");
          if (itemsSync !== todayStr && posApi?.syncItems) {
            setIsMasterSyncing(true);
            setMasterSyncLabel("Syncing Master Items...");
            const res = await posApi.syncItems(false);
            if (res?.status === "success" || res?.success || res?.data?.success) {
              localStorage.setItem("last_items_sync", todayStr);
            }
          }

          if ((window as any).electron?.ipcRenderer?.invoke) {
            if (currentFy) {
              await (window as any).electron.ipcRenderer.invoke(
                "trigger-background-sync",
                currentFy,
              );
            }
            await (window as any).electron.ipcRenderer.invoke(
              "trigger-invoice-sync",
            );
            await (window as any).electron.ipcRenderer.invoke(
              "trigger-shift-sync",
            );
          } else if (posApi) {
            if (posApi.triggerBackgroundSync && currentFy)
              await posApi.triggerBackgroundSync(currentFy);
            if (posApi.triggerInvoiceSync)
              await posApi.triggerInvoiceSync();
            if (posApi.triggerShiftSync)
              await posApi.triggerShiftSync();
          }
        } catch (error) {
          console.error("Failed to trigger syncs on reconnect:", error);
        } finally {
          setIsMasterSyncing(false);
          setMasterSyncLabel("");
        }
      };
      triggerOnlineSyncs();
    }
  }, [isServerOnline, branchCode, fyCode]);

  useEffect(() => {
    firstButtonRef.current?.focus();
    buttonRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    const checkActiveSession = async () => {
      if (!branchCode || !terminalCode) return;
      try {
        const reqData = {
          branch_code: branchCode,
          terminal_code: terminalCode,
        };
        const res = (window as any).electron?.ipcRenderer?.invoke
          ? await (window as any).electron.ipcRenderer.invoke(
              "get-active-terminal-session",
              reqData,
            )
          : await (window as any).posApi?.getActiveTerminalSession?.(reqData);

        if (
          res?.success &&
          res?.session &&
          res.session.status?.toLowerCase() === "open"
        ) {
          setActiveSession(res.session);
          let isPastDay = false;
          if (res?.session?.isPreviousDay === true) {
            isPastDay = true;
          } else {
            const openTimeStr =
              res.session.raw_opened_at ||
              res.session.opened_at ||
              res.session.created_at;
            if (openTimeStr) {
              let openDate = new Date();
              if (typeof openTimeStr === "number")
                openDate = new Date(openTimeStr);
              else if (typeof openTimeStr === "string") {
                const ddMatch = openTimeStr.match(/^(\d{2})-(\d{2})-(\d{4})/);
                if (ddMatch) {
                  openDate = new Date(
                    Number(ddMatch[3]),
                    Number(ddMatch[2]) - 1,
                    Number(ddMatch[1]),
                  );
                } else {
                  let str = openTimeStr;
                  if (str.includes(" ") && !str.includes("T"))
                    str = str.replace(" ", "T") + "Z";
                  const d = new Date(str);
                  if (!isNaN(d.getTime())) openDate = d;
                }
              }
              const today = new Date();
              const openDay = new Date(
                openDate.getFullYear(),
                openDate.getMonth(),
                openDate.getDate(),
              ).getTime();
              const todayDay = new Date(
                today.getFullYear(),
                today.getMonth(),
                today.getDate(),
              ).getTime();
              isPastDay = openDay < todayDay;
            }
          }
          if (isPastDay) {
            setForceEndDay(true);
            setShowEndDayModal(true);
            setShowStartDayModal(false);
          } else {
            setForceEndDay(false);
            setShowStartDayModal(false);
          }
          return;
        }
        if (
          res &&
          (!res.session || res.session.status?.toLowerCase() !== "open")
        ) {
          if (activeSession && activeSession.status?.toLowerCase() === "open")
            return;
          setActiveSession(null);
          setForceEndDay(false);
          const lastSessionRes = (window as any).electron?.ipcRenderer?.invoke
            ? await (window as any).electron.ipcRenderer.invoke(
                "get-last-closed-session",
                reqData,
              )
            : await (window as any).posApi?.getLastClosedSession?.(reqData);

          if (lastSessionRes?.success && lastSessionRes?.session) {
            setPreviousClosing(lastSessionRes.session.closing_amount);
            setPreviousDifference(lastSessionRes.session.difference);

            const openTimeStr =
              lastSessionRes.session.raw_opened_at ||
              lastSessionRes.session.opened_at ||
              lastSessionRes.session.created_at;

            if (openTimeStr) {
              // openTimeStr is available but its parsed Date is not needed here.
            }
          } else {
            setPreviousClosing(null);
            setPreviousDifference(null);
          }

          setShowStartDayModal(true);
        }
      } catch (e) {
        console.error("❌ Failed to check active terminal session", e);
      }
    };
    checkActiveSession();
  }, [branchCode, terminalCode]);

  const handleStartDay = useCallback(
    async (openingBalance: number) => {
      try {
        const reqData = {
          user_id: Number(userId) || 0,
          branch_code: branchCode,
          terminal_code: terminalCode,
          opening_amount: openingBalance,
          notes: "Started day from Main Menu",
        };
        const res = (window as any).electron?.ipcRenderer?.invoke
          ? await (window as any).electron.ipcRenderer.invoke(
              "open-terminal-session",
              reqData,
            )
          : await (window as any).posApi?.openTerminalSession?.(reqData);

        if (res?.success) {
          setShowStartDayModal(false);
          toast.success("Day started successfully!");
          if (res.session) setActiveSession({ ...res.session, status: "open" });
          else {
            const checkReq = {
              branch_code: branchCode,
              terminal_code: terminalCode,
            };
            const activeRes = (window as any).electron?.ipcRenderer?.invoke
              ? await (window as any).electron.ipcRenderer.invoke(
                  "get-active-terminal-session",
                  checkReq,
                )
              : await (window as any).posApi?.getActiveTerminalSession?.(
                  checkReq,
                );
            if (activeRes?.success && activeRes?.session)
              setActiveSession(activeRes.session);
          }
        } else {
          toast.error(
            "Failed to start day: " + (res?.error || "Unknown error"),
          );
        }
      } catch (err: any) {
        toast.error("Failed to start day: " + err.message);
      }
    },
    [userId, branchCode, terminalCode],
  );

  const handleEndDay = useCallback(
    async (closingData: {
      cash_amount: number;
      card_amount: number;
      upi_amount: number;
      cash_expected: number;
      card_expected: number;
      upi_expected: number;
      cash_difference: number;
      card_difference: number;
      upi_difference: number;
      notes?: string;
    }) => {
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
          setForceEndDay(false);
          // setIsDayEndedForToday(wasOpenedToday);
          onLogoutProp();
        } else {
          toast.error("Failed to end day: " + (res?.error || "Unknown error"));
        }
      } catch (err: any) {
        toast.error("Failed to end day: " + err.message);
      }
    },
    [activeSession, onLogoutProp],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showGstModal || showStartDayModal || showEndDayModal) return;
      if (e.key === "F10") {
        e.preventDefault();
        handleLogoutClick();
        return;
      }
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key))
        return;
      const activeIdx = buttonRefs.current.findIndex(
        (ref) => ref && ref === document.activeElement,
      );
      if (activeIdx === -1) {
        e.preventDefault();
        buttonRefs.current[0]?.focus();
        return;
      }
      let nextIdx = activeIdx;
      const columns = window.innerWidth >= 768 ? 3 : 1;
      if (e.key === "ArrowRight") nextIdx += 1;
      else if (e.key === "ArrowLeft") nextIdx -= 1;
      else if (e.key === "ArrowDown") nextIdx += columns;
      else if (e.key === "ArrowUp") nextIdx -= columns;
      if (nextIdx >= 0 && nextIdx < buttonRefs.current.length) {
        e.preventDefault();
        buttonRefs.current[nextIdx]?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showGstModal, showStartDayModal, showEndDayModal, handleLogoutClick]);

  const handleGstModalClose = useCallback(() => setShowGstModal(false), []);

  const handleGstModalSuccess = useCallback(
    (gstin: string, details: any) => {
      setShowGstModal(false);
      navigate("/b2b-sale", { state: { gstin, companyDetails: details } });
    },
    [navigate],
  );

  const handleMenuClick = async (item: any) => {
    if (isSyncActive) {
      toast.error(
        "Sync in progress. Please wait until synchronization completes.",
      );
      return;
    }
    if (forceEndDay && item.path !== "/sync-dashboard") {
      toast.error("Please end the previous day's session first.");
      setShowEndDayModal(true);
      return;
    }
    if (
      (!activeSession || activeSession.status?.toLowerCase() !== "open") &&
      (item.path === "/pos" || item.path === "/b2b-sale")
    ) {
      toast.error("Please start the day before starting a sale.");
      setShowStartDayModal(true);
      return;
    }
    if (item.path === "/pos" || item.path === "/b2b-sale") {
      const isB2B = item.path === "/b2b-sale";
      let toastId;
      try {
        if (window.posApi && (window.posApi as any).getLastSyncedInvoice) {
          toastId = toast.loading("Verifying invoice series...");
          await (window.posApi as any).getLastSyncedInvoice({
            branch_code: branchCode,
            terminal_code: terminalCode,
            fy_code: fyCode,
            cashier_id: userId,
            isB2B,
            doc_type: isB2B ? 2 : 1,
            isServerOnline,
          });
          toast.dismiss(toastId);
        }
      } catch (error) {
        console.error("Failed to verify invoice series", error);
        if (toastId) toast.dismiss(toastId);
      }
      if (isB2B) setShowGstModal(true);
      else navigate(item.path);
    } else {
      navigate(item.path);
    }
  };

  return {
    firstButtonRef,
    buttonRefs,
    showGstModal,
    showStartDayModal,
    showEndDayModal,
    activeSession,
    pendingTxCount,
    previousClosing,
    previousDifference,
    branchName,
    branchCode,
    terminalCode,
    finYear,
    fyCode,
    userId,
    userName,
    userRole,
    forceEndDay,
    syncStatus,
    bgSyncStatus,
    isSyncing,
    isMasterSyncing,
    masterSyncLabel,
    isSyncActive,
    isServerOnline,
    isNetworkOnline,
    setShowEndDayModal,
    setShowStartDayModal,
    handleLogoutClick,
    handleStartDay,
    handleEndDay,
    handleGstModalClose,
    handleGstModalSuccess,
    handleMenuClick,
  };
}
