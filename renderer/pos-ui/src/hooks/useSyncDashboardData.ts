import { useState, useEffect, useRef } from "react";
import { Box, Database, Tag, Store, Key, CreditCard } from "lucide-react";
import toast from "react-hot-toast";
import { type TabType } from "../features/syncDashboard/DashboardTabs";

export function useSyncDashboardData(
  activeTab: TabType,
  branchCode: string,
  fyCode: string,
) {
  const [isSyncing, setIsSyncing] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isLoadingData, setIsLoadingData] = useState(false);

  const [fullData, setFullData] = useState({
    branchesTotal: 0,
    schemesTotal: 0,
    itemsTotal: 0,
    stockTotal: 0,
    otpsTotal: 0,
    edcTotal: 0,
    transactions: [] as any[],
    invoiceSeries: [] as any[],
    stocks: [] as any[],
    schemes: [] as any[],
    schemeAnalytics: null as any,
    itemAnalytics: null as any,
  });

  const [syncDates, setSyncDates] = useState({
    items: localStorage.getItem("last_items_sync") || "Never",
    stock: localStorage.getItem(`last_stock_sync_${branchCode}`) || "Never",
    schemes: localStorage.getItem("last_schemes_sync") || "Never",
    branches: localStorage.getItem("last_branches_sync") || "Never",
    otps: localStorage.getItem("last_otps_sync") || "Never",
    edc: localStorage.getItem(`last_edc_sync_${branchCode}`) || "Never",
  });

  // Initial and refreshed data fetch
  useEffect(() => {
    const fetchData = async () => {
      if (!window.posApi) return;
      setIsLoadingData(true);
      try {
        const [
          branchesCount,
          schemesCount,
          itemsCount,
          stockCount,
          otpsCount,
          edcCount,
          transactionsRes,
          invoiceSeriesRes,
          schemeAnalyticsRes,
          itemAnalyticsRes,
        ] = await Promise.all([
          (window.posApi as any).getBranchesCount?.() || 0,
          (window.posApi as any).getSchemesCount?.() || 0,
          (window.posApi as any).getItemsCount?.() || 0,
          (window.posApi as any).getStockCount?.(branchCode) || 0,
          (window.posApi as any).getOtpCount?.() || 0,
          (window.posApi as any).getEdcCount?.(branchCode) || 0,
          (window.posApi as any).getTransactions?.({
            branch_code: branchCode,
            fy_code: fyCode,
          }),
          (window.posApi as any).getAllInvoiceSeries?.(fyCode) || [],
          (window.posApi as any).getSchemeAnalytics?.() || null,
          (window.posApi as any).getItemAnalytics?.() || null,
        ]);

        const sortedTransactions = (transactionsRes || []).sort(
          (a: any, b: any) => {
            const timeA = a.created_at || a.time || "";
            const timeB = b.created_at || b.time || "";
            return timeA < timeB ? 1 : timeA > timeB ? -1 : 0;
          },
        );

        setFullData((prev) => ({
          ...prev,
          branchesTotal: branchesCount,
          schemesTotal: schemesCount,
          itemsTotal: itemsCount,
          stockTotal: stockCount,
          otpsTotal: otpsCount,
          edcTotal: edcCount,
          transactions: sortedTransactions,
          invoiceSeries: invoiceSeriesRes,
          schemeAnalytics: schemeAnalyticsRes,
          itemAnalytics: itemAnalyticsRes,
        }));
      } catch (error) {
        console.error(`Error fetching data:`, error);
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchData();
  }, [branchCode, fyCode, refreshTrigger]);

  // Auto-refresh transactions and invoices every 5 seconds if there are pending syncs
  const transactionsRef = useRef(fullData.transactions);
  const invoiceSeriesRef = useRef(fullData.invoiceSeries);

  useEffect(() => {
    transactionsRef.current = fullData.transactions;
  }, [fullData.transactions]);

  useEffect(() => {
    invoiceSeriesRef.current = fullData.invoiceSeries;
  }, [fullData.invoiceSeries]);

  useEffect(() => {
    const interval = setInterval(async () => {
      const hasPendingTx = transactionsRef.current.some(
        (tx: any) => tx.sync_status !== 1,
      );
      const hasPendingInvoice = invoiceSeriesRef.current.some(
        (inv: any) => inv.sync_status !== 1,
      );

      if ((hasPendingTx || hasPendingInvoice) && window.posApi) {
        try {
          const updates: any = {};

          if (hasPendingTx) {
            const transactionsRes = await (
              window.posApi as any
            ).getTransactions?.({
              branch_code: branchCode,
              fy_code: fyCode,
            });
            updates.transactions = (transactionsRes || []).sort(
              (a: any, b: any) => {
                const timeA = a.created_at || a.time || "";
                const timeB = b.created_at || b.time || "";
                return timeA < timeB ? 1 : timeA > timeB ? -1 : 0;
              },
            );
          }

          if (hasPendingInvoice) {
            updates.invoiceSeries =
              (await (window.posApi as any).getAllInvoiceSeries?.(fyCode)) ||
              [];
          }

          if (Object.keys(updates).length > 0) {
            setFullData((prev) => ({ ...prev, ...updates }));
          }
        } catch (error) {
          console.error("Auto-refresh failed:", error);
        }
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [branchCode, fyCode]);

  // Dynamic fetch specifically for stocks/schemes/comparison tabs
  useEffect(() => {
    if (activeTab === "stocks" && fullData.stocks.length === 0) {
      const fetchStocks = async () => {
        setIsLoadingData(true);
        try {
          let res = [];
          if (window.posApi) {
            if ((window.posApi as any).getAllStock) {
              res = await (window.posApi as any).getAllStock();
            } else if ((window.posApi as any).getAllStocks) {
              res = await (window.posApi as any).getAllStocks();
            } else if ((window.posApi as any).getStockByLogicUserCodeSqlite) {
              res = await (window.posApi as any).getStockByLogicUserCodeSqlite(
                "",
              );
            }
          }
          setFullData((prev) => ({ ...prev, stocks: res || [] }));
        } catch (err) {
          console.error("Failed to fetch stocks:", err);
        } finally {
          setIsLoadingData(false);
        }
      };
      fetchStocks();
    } else if (activeTab === "schemes" && fullData.schemes.length === 0) {
      const fetchSchemes = async () => {
        setIsLoadingData(true);
        try {
          let res = [];
          if (window.posApi) {
            if ((window.posApi as any).getAllSchemes) {
              res = await (window.posApi as any).getAllSchemes();
            } else if ((window.posApi as any).getSchemes) {
              res = await (window.posApi as any).getSchemes();
            }
          }
          setFullData((prev) => ({ ...prev, schemes: res || [] }));
        } catch (err) {
          console.error("Failed to fetch schemes:", err);
        } finally {
          setIsLoadingData(false);
        }
      };
      fetchSchemes();
    } else if (
      activeTab === "comparisonData" &&
      (!fullData.schemeAnalytics || !fullData.itemAnalytics)
    ) {
      const fetchComparison = async () => {
        setIsLoadingData(true);
        try {
          let res = null;
          let itemRes = null;
          if (window.posApi && (window.posApi as any).getSchemeAnalytics) {
            res = await (window.posApi as any).getSchemeAnalytics();
            itemRes =
              (await (window.posApi as any).getItemAnalytics?.()) || null;
          }
          setFullData((prev) => ({
            ...prev,
            schemeAnalytics: res,
            itemAnalytics: itemRes,
          }));
        } catch (err) {
          console.error("Failed to fetch comparison data:", err);
        } finally {
          setIsLoadingData(false);
        }
      };
      fetchComparison();
    }
  }, [
    activeTab,
    fullData.stocks.length,
    fullData.schemes.length,
    fullData.schemeAnalytics,
    fullData.itemAnalytics,
  ]);

  const updateSyncDate = (key: string, stateKey: string) => {
    const todayStr = new Date().toDateString();
    localStorage.setItem(key, todayStr);
    setSyncDates((prev) => ({ ...prev, [stateKey]: todayStr }));
  };

  const handleSync = async (
    type: string,
    syncFn: () => Promise<any>,
    storageKey: string,
    stateKey: string,
  ) => {
    setIsSyncing(type);
    const toastId = toast.loading(`Syncing ${type}...`);
    try {
      const res = await syncFn();
      if (res) {
        if (
          res.status === "error" ||
          res.success === false ||
          res.status === 0 ||
          res.error
        ) {
          const errMsg =
            res.message ||
            res.error ||
            (res.reason ? `Failed: ${res.reason}` : `Failed to sync ${type}`);
          toast.error(errMsg, { id: toastId });
          return;
        }
        if (res.data && res.data.success === false) {
          const errMsg =
            res.data.message ||
            res.data.error ||
            (res.data.reason
              ? `Failed: ${res.data.reason}`
              : `Failed to sync ${type}`);
          toast.error(errMsg, { id: toastId });
          return;
        }
      }
      updateSyncDate(storageKey, stateKey);
      setRefreshTrigger((prev) => prev + 1);
      toast.success(`${type} synced successfully!`, { id: toastId });
    } catch (error: any) {
      toast.error(`Failed to sync ${type}: ${error.message || error}`, {
        id: toastId,
      });
    } finally {
      setIsSyncing(null);
    }
  };

  const handleManualSync = async (bill_no: string) => {
    if (!window.posApi) return;
    setIsSyncing("Transaction");
    const toastId = toast.loading(`Syncing ${bill_no}...`);
    try {
      const res = await (window.posApi as any).syncSpecificTransaction?.(
        bill_no,
        fyCode,
      );
      if (
        res &&
        (res.status === "error" || res.success === false || res.error)
      ) {
        const errMsg =
          res.message ||
          res.error ||
          "Failed to sync transaction to server";
        toast.error(`Sync failed: ${errMsg}`, { id: toastId });
        return;
      }
      toast.success("Synced successfully", { id: toastId });
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      toast.error(`Sync failed: ${err.message || err}`, { id: toastId });
    } finally {
      setIsSyncing(null);
    }
  };

  const syncActions = [
    {
      id: "items",
      title: "Item Master",
      icon: Box,
      date: syncDates.items,
      color: "blue",
      total: fullData.itemsTotal,
      action: () =>
        handleSync(
          "Items",
          () => (window.posApi as any).syncItems(true),
          "last_items_sync",
          "items",
        ),
    },
    {
      id: "stock",
      title: "Stock",
      icon: Database,
      date: syncDates.stock,
      color: "emerald",
      total: fullData.stockTotal,
      action: () =>
        handleSync(
          "Stock",
          () => (window.posApi as any).syncStock(branchCode, true),
          `last_stock_sync_${branchCode}`,
          "stock",
        ),
    },
    {
      id: "schemes",
      title: "Schemes",
      icon: Tag,
      date: syncDates.schemes,
      color: "purple",
      total: fullData.schemesTotal,
      action: () =>
        handleSync(
          "Schemes",
          () => (window.posApi as any).syncSchemes(true),
          "last_schemes_sync",
          "schemes",
        ),
    },
    {
      id: "branches",
      title: "Branch Master",
      icon: Store,
      date: syncDates.branches,
      color: "amber",
      total: fullData.branchesTotal,
      action: () =>
        handleSync(
          "Branches",
          () => (window.posApi as any).syncBranches(true),
          "last_branches_sync",
          "branches",
        ),
    },
    {
      id: "otps",
      title: "Offline OTPs",
      icon: Key,
      date: syncDates.otps,
      color: "rose",
      total: fullData.otpsTotal,
      action: () =>
        handleSync(
          "OTPs",
          () => {
            const invoke = (window as any).electron?.ipcRenderer?.invoke;
            if (invoke) {
              return invoke("sync-otps", true);
            }
            const api = window.posApi as any;
            const syncFn = api.syncOtps || api.syncOtpData || api.syncOtp;
            return syncFn
              ? syncFn(true)
              : Promise.reject(new Error("OTP sync API not found"));
          },
          "last_otps_sync",
          "otps",
        ),
    },
    {
      id: "edc",
      title: "EDC Configuration",
      icon: CreditCard,
      date: syncDates.edc,
      color: "emerald",
      total: fullData.edcTotal,
      action: () =>
        handleSync(
          "EDC Config",
          () => {
            const invoke = (window as any).electron?.ipcRenderer?.invoke;
            if (invoke) {
              return invoke("sync-edc", branchCode, true);
            }
            const api = window.posApi as any;
            const syncFn = api.syncEdc || api.syncEdcData;
            return syncFn
              ? syncFn(branchCode, true)
              : Promise.reject(new Error("EDC sync API not found"));
          },
          `last_edc_sync_${branchCode}`,
          "edc",
        ),
    },
  ];

  return {
    fullData,
    syncDates,
    isLoadingData,
    isSyncing,
    setIsSyncing,
    syncActions,
    handleManualSync,
    setRefreshTrigger,
  };
}
