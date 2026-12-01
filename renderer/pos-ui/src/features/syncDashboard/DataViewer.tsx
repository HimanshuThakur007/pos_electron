import React, { useMemo } from "react";
import {
  Search,
  Download,
  Printer,
  UploadCloud,
  Lock,
  Loader2,
  Building2,
  RefreshCcw,
  FolderSync,
  Hash,
  Package,
  Tag,
  Inbox,
} from "lucide-react";
import ComparisonDataViewer from "./ComparisonDataViewer";
import SalesReportViewer from "./SalesReportViewer";
import TestPrintViewer from "./TestPrintViewer";
import SyncActionsViewer from "./SyncActionsViewer";

const MODULE_META: Record<
  string,
  { title: string; subtitle: string; icon: React.ElementType }
> = {
  retailBills: {
    title: "Sale Bills History",
    subtitle: "Retail billing transactions & thermal receipts history",
    icon: Printer,
  },
  b2bBills: {
    title: "B2B Tax Invoices",
    subtitle: "B2B invoices & company billing records",
    icon: Building2,
  },
  retailSync: {
    title: "Sales Sync Tracker",
    subtitle: "Real-time retail transaction server sync status",
    icon: RefreshCcw,
  },
  b2bSync: {
    title: "B2B Sync Tracker",
    subtitle: "B2B transaction server sync queue & payload status",
    icon: FolderSync,
  },
  invoiceSeries: {
    title: "Invoice Series Sync",
    subtitle: "Financial year invoice series & terminal counters",
    icon: Hash,
  },
  stocks: {
    title: "Stocks Inventory Master",
    subtitle: "Branch stock SKUs, lot MRPs & warehouse quantities",
    icon: Package,
  },
  schemes: {
    title: "Schemes & Promotions Master",
    subtitle: "Active promotional offers & discount schemes",
    icon: Tag,
  },
};

const formatDateTimeIST = (
  dateStr: string | number | Date | null | undefined,
) => {
  if (!dateStr) return "—";
  let parsedDate = dateStr;
  if (
    typeof dateStr === "string" &&
    dateStr.includes(" ") &&
    !dateStr.includes("T")
  ) {
    parsedDate = dateStr.replace(" ", "T") + "Z";
  }
  const d = new Date(parsedDate);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const SearchInput = ({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
}) => (
  <div className="relative shrink-0 group flex-1">
    <input
      type="text"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full h-9 rounded-xl border border-slate-200/90 bg-slate-50/80 px-3.5 pl-9 pr-12 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white shadow-2xs transition-all"
    />
    <Search
      size={14}
      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors pointer-events-none"
    />
    {value ? (
      <button
        onClick={() => onChange({ target: { value: "" } } as any)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 transition-colors"
      >
        ×
      </button>
    ) : (
      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9.5px] font-mono font-bold text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded shadow-2xs pointer-events-none">
        ⌘F
      </span>
    )}
  </div>
);

const getStatusBadge = (status: number) => {
  switch (status) {
    case 1:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]"></span>
          Synced
        </span>
      );
    case 2:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200/80 shadow-2xs">
          <Loader2 size={10} className="animate-spin text-blue-600" />
          Syncing
        </span>
      );
    case -1:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200/80 shadow-2xs">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
          Failed
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
          Pending
        </span>
      );
  }
};

import { type TabType } from "./DashboardTabs";

interface DataViewerProps {
  activeTab: TabType;
  syncActionsList?: any[];
  data: any[];
  total: number;
  pagination: { currentPage: number; limit: number };
  onPageChange: (page: number) => void;
  searchTerm: string;
  onSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  searchPlaceholder: string;
  onExport?: () => void;
  onSecureExport?: () => void | Promise<void>;
  isLoading: boolean;
  isSearching: boolean;
  colSpan: number;
  dynamicKeys: string[];
  onReprint: (bill: any) => void;
  reprintingBillNo?: string | null;
  onManualSync: (bill_no: string) => void;
  isSyncing: string | null;
  onTriggerInvoiceSync: () => void;
}

const EmptyState: React.FC<{
  isSearching: boolean;
  searchTerm?: string;
  onClearSearch?: () => void;
  tabTitle?: string;
}> = ({ isSearching, searchTerm, onClearSearch, tabTitle }) => {
  return (
    <div className="py-16 px-6 flex flex-col items-center justify-center text-center animate-fadeIn select-none">
      <div className="relative mb-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200/80 border border-slate-200 flex items-center justify-center shadow-inner relative z-10">
          {searchTerm || isSearching ? (
            <Search className="w-8 h-8 text-blue-500 animate-pulse" />
          ) : (
            <Inbox className="w-8 h-8 text-slate-400" />
          )}
        </div>
        <div className="absolute -inset-2 bg-blue-500/10 rounded-3xl blur-md -z-0"></div>
      </div>

      <h4 className="text-sm font-extrabold text-slate-800 tracking-tight">
        {searchTerm ? "No Matching Records Found" : "No Records Available"}
      </h4>

      <p className="text-xs text-slate-500 max-w-sm mt-1.5 leading-relaxed font-medium">
        {searchTerm ? (
          <>
            No records matched{" "}
            <span className="font-semibold text-slate-700 font-mono bg-slate-100 px-1.5 py-0.5 rounded">
              "{searchTerm}"
            </span>
            . Try refining your keyword or clearing filters.
          </>
        ) : (
          <>
            There are currently no items logged in{" "}
            <span className="font-semibold text-slate-700">
              {tabTitle || "this module"}
            </span>
            . New transactions or master updates will appear here automatically.
          </>
        )}
      </p>

      {searchTerm && onClearSearch && (
        <button
          onClick={onClearSearch}
          className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs hover:shadow-md transition-all cursor-pointer"
        >
          <span>Clear Search</span>
          <span className="text-[10px] font-mono opacity-70">⌘F</span>
        </button>
      )}
    </div>
  );
};

const LoadingState: React.FC<{ isSearching?: boolean }> = ({ isSearching }) => (
  <div className="py-16 px-6 flex flex-col items-center justify-center text-center animate-fadeIn select-none">
    <div className="relative mb-3">
      <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shadow-xs">
        <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
      </div>
    </div>
    <h4 className="text-xs font-bold text-slate-800 tracking-tight">
      {isSearching ? "Searching Records..." : "Loading Module Data..."}
    </h4>
    <p className="text-[11px] text-slate-400 mt-1 font-medium">
      Fetching latest records from system database
    </p>
  </div>
);

const Th: React.FC<{
  children?: React.ReactNode;
  className?: string;
  sortKey?: string;
  currentSortKey?: string | null;
  sortDirection?: "asc" | "desc";
  onSort?: (key: string) => void;
}> = ({
  children,
  className = "",
  sortKey,
  currentSortKey,
  sortDirection,
  onSort,
}) => {
  const isSorted = Boolean(sortKey && currentSortKey === sortKey);

  return (
    <th
      onClick={() => sortKey && onSort && onSort(sortKey)}
      className={`px-4 py-3 font-extrabold text-[11px] uppercase tracking-wider text-slate-300 whitespace-nowrap bg-slate-900 sticky top-0 z-10 border-b border-slate-700/80 shadow-xs select-none ${
        sortKey ? "cursor-pointer hover:bg-slate-800 hover:text-white transition-colors" : ""
      } ${className || ""}`}
    >
      <div
        className={`flex items-center gap-1.5 ${
          className.includes("text-center")
            ? "justify-center"
            : className.includes("text-right")
              ? "justify-end"
              : "justify-start"
        }`}
      >
        <span>{children}</span>
        {sortKey && (
          <span
            className={`text-[10px] font-mono transition-opacity ${
              isSorted
                ? "opacity-100 text-blue-400 font-extrabold"
                : "opacity-40 group-hover:opacity-80"
            }`}
          >
            {isSorted ? (sortDirection === "asc" ? "▲" : "▼") : "↕"}
          </span>
        )}
      </div>
    </th>
  );
};

const Td: React.FC<{ children?: React.ReactNode; className?: string }> = ({
  children,
  className = "",
}) => {
  const hasTextColor = className.includes("text-");
  return (
    <td
      className={`px-4 py-2.5 text-xs ${
        hasTextColor ? "" : "text-slate-700"
      } font-medium ${className || ""}`}
    >
      {children}
    </td>
  );
};

export default function DataViewer({
  activeTab,
  syncActionsList = [],
  data,
  total: _total,
  pagination: _pagination,
  onPageChange: _onPageChange,
  searchTerm,
  onSearchChange,
  searchPlaceholder,
  onExport,
  onSecureExport,
  isLoading,
  isSearching,
  colSpan,
  dynamicKeys,
  onReprint,
  reprintingBillNo,
  onManualSync,
  isSyncing,
  onTriggerInvoiceSync,
}: DataViewerProps) {
  const [isExportingAdmin, setIsExportingAdmin] = React.useState(false);
  const tableContainerRef = React.useRef<HTMLDivElement>(null);

  // Progressive Infinite Scroll State
  const [visibleCount, setVisibleCount] = React.useState(30);

  // Column Sort State
  const [sortConfig, setSortConfig] = React.useState<{
    key: string | null;
    direction: "asc" | "desc";
  }>({ key: null, direction: "asc" });

  // Reset scroll position and visibleCount smoothly on activeTab change
  React.useEffect(() => {
    setVisibleCount(30);
    setSortConfig({ key: null, direction: "asc" });
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [activeTab, searchTerm]);

  const handleTableScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollTop === 0) return;

    if (
      scrollHeight - scrollTop - clientHeight < 180 &&
      visibleCount < sortedData.length
    ) {
      setVisibleCount((prev) => Math.min(prev + 25, sortedData.length));
    }
  };

  const handleSort = (key: string) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  const sortedData = useMemo(() => {
    if (!sortConfig.key) return data;

    const key = sortConfig.key;
    const isAsc = sortConfig.direction === "asc";

    return [...data].sort((a, b) => {
      let valA = a[key];
      let valB = b[key];

      if (valA === null || valA === undefined) return isAsc ? 1 : -1;
      if (valB === null || valB === undefined) return isAsc ? -1 : 1;

      if (typeof valA === "number" && typeof valB === "number") {
        return isAsc ? valA - valB : valB - valA;
      }

      const numA = Number(valA);
      const numB = Number(valB);
      if (!isNaN(numA) && !isNaN(numB) && typeof valA !== "boolean") {
        return isAsc ? numA - numB : numB - numA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();

      return isAsc ? strA.localeCompare(strB) : strB.localeCompare(strA);
    });
  }, [data, sortConfig]);

  const visibleData = useMemo(() => {
    return sortedData.slice(0, visibleCount);
  }, [sortedData, visibleCount]);

  const totals = useMemo(() => {
    let qty = 0;
    let grandTotal = 0;
    let cash = 0;
    let card = 0;
    let upi = 0;
    let gv = 0;

    data.forEach((tx) => {
      qty += Number(tx.total_qty || 0);
      grandTotal += Number(tx.grand_total || 0);

      let paymentsArr = [];
      if (typeof tx.payments === "string") {
        try {
          paymentsArr = JSON.parse(tx.payments);
        } catch (e) {}
      } else if (Array.isArray(tx.payments)) {
        paymentsArr = tx.payments;
      }

      if (paymentsArr && paymentsArr.length > 0) {
        paymentsArr.forEach((p: any) => {
          const mode = (p.mode || "").toLowerCase();
          const amount = Number(p.amount || 0);
          if (mode === "cash") cash += amount;
          else if (mode === "card") card += amount;
          else if (mode === "upi") upi += amount;
          else if (mode === "gv") gv += amount;
        });
      } else {
        const mode = (tx.payment_mode || "cash").toLowerCase();
        const amount = Number(tx.grand_total || 0);
        if (mode === "cash") cash += amount;
        else if (mode === "card") card += amount;
        else if (mode === "upi") upi += amount;
        else if (mode === "gv") gv += amount;
      }
    });

    return { qty, grandTotal, cash, card, upi, gv };
  }, [data]);

  const totalStockQty = useMemo(() => {
    if (activeTab !== "stocks") return 0;
    return data.reduce((sum, item) => {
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
  }, [activeTab, data]);

  const handleAdminExport = async () => {
    if (!onSecureExport) return;
    setIsExportingAdmin(true);
    try {
      await onSecureExport();
    } catch (e) {
      console.error(e);
    } finally {
      setIsExportingAdmin(false);
    }
  };

  const isBillTab = activeTab === "retailBills" || activeTab === "b2bBills";
  const isSyncTab = activeTab === "retailSync" || activeTab === "b2bSync";
  const isDynamicTab = activeTab === "stocks" || activeTab === "schemes";
  const isInvoiceTab = activeTab === "invoiceSeries";

  const renderTableHeader = () => {
    if (isBillTab) {
      return (
        <tr>
          <Th sortKey="bill_no" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort}>Bill No</Th>
          <Th sortKey="created_at" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort}>Date</Th>
          <Th sortKey="customer_name" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort}>Customer</Th>
          <Th sortKey="total_qty" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort} className="text-center">Qty</Th>
          <Th sortKey="grand_total" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort} className="text-right">Net Amt</Th>
          <Th className="text-right">Cash</Th>
          <Th className="text-right">Card</Th>
          <Th className="text-right">Upi</Th>
          <Th className="text-right">GV</Th>
          <Th className="text-center">Action</Th>
        </tr>
      );
    }
    if (isSyncTab) {
      return (
        <tr>
          <Th sortKey="bill_no" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort}>Bill No</Th>
          <Th sortKey="created_at" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort}>Date</Th>
          <Th sortKey="grand_total" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort} className="text-right">Amount</Th>
          <Th sortKey="sync_status" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort} className="text-center">Status</Th>
          <Th className="text-center">Action</Th>
        </tr>
      );
    }
    if (isInvoiceTab) {
      return (
        <tr>
          <Th sortKey="doc_type" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort}>Doc Type</Th>
          <Th sortKey="branch_code" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort}>Branch</Th>
          <Th sortKey="terminal_code" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort} className="text-center">Terminal</Th>
          <Th sortKey="fy_code" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort} className="text-center">FY Code</Th>
          <Th sortKey="current_number" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort} className="text-center">Current No.</Th>
          <Th sortKey="sync_status" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort} className="text-center">Sync Status</Th>
          <Th sortKey="updated_at" currentSortKey={sortConfig.key} sortDirection={sortConfig.direction} onSort={handleSort} className="text-right">Last Updated</Th>
          <Th className="text-center">Action</Th>
        </tr>
      );
    }
    if (isDynamicTab) {
      return (
        <tr>
          {dynamicKeys.map((key) => {
            const isQty = activeTab === "stocks" && /stock.*qty|^qty$/i.test(key);
            return (
              <Th
                key={key}
                sortKey={key}
                currentSortKey={sortConfig.key}
                sortDirection={sortConfig.direction}
                onSort={handleSort}
                className={`whitespace-nowrap ${isQty ? "text-right" : ""}`}
              >
                {key.replace(/_/g, " ")}
              </Th>
            );
          })}
        </tr>
      );
    }
    return null;
  };

  const renderTableRow = (row: any, i: number) => {
    const rowClass = `border-b border-slate-100/90 hover:bg-blue-50/70 transition-colors group ${
      i % 2 === 0 ? "bg-white" : "bg-slate-50/40"
    }`;

    const formattedDate = formatDateTimeIST(
      row.created_at || row.time || row.updated_at,
    );
    const formattedAmt = `₹${Number(row.grand_total || 0).toFixed(2)}`;

    if (isBillTab) {
      let cash = 0;
      let card = 0;
      let upi = 0;
      let gv = 0;

      let paymentsArr = [];
      if (typeof row.payments === "string") {
        try {
          paymentsArr = JSON.parse(row.payments);
        } catch (e) {}
      } else if (Array.isArray(row.payments)) {
        paymentsArr = row.payments;
      }

      if (paymentsArr && paymentsArr.length > 0) {
        paymentsArr.forEach((p: any) => {
          const mode = (p.mode || "").toLowerCase();
          const amount = Number(p.amount || 0);
          if (mode === "cash") cash += amount;
          else if (mode === "card") card += amount;
          else if (mode === "upi") upi += amount;
          else if (mode === "gv") gv += amount;
        });
      } else {
        const mode = (row.payment_mode || "cash").toLowerCase();
        const amount = Number(row.grand_total || 0);
        if (mode === "cash") cash += amount;
        else if (mode === "card") card += amount;
        else if (mode === "upi") upi += amount;
        else if (mode === "gv") gv += amount;
      }

      return (
        <tr key={i} className={rowClass}>
          <Td className="font-mono font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
            {row.bill_no}
          </Td>
          <Td className="font-mono text-[11px] text-slate-600">{formattedDate}</Td>
          <Td className="text-slate-700">
            <span className="font-semibold">{row.customer_name || "Walk-in"}</span>
            {row.customer_mobile && (
              <div className="text-[10.5px] text-slate-400 font-mono">
                {row.customer_mobile}
              </div>
            )}
          </Td>
          <Td className="text-center font-mono font-bold text-slate-800">{row.total_qty || 0}</Td>
          <Td className="font-mono font-bold text-slate-900 text-right">
            {formattedAmt}
          </Td>
          <Td className="text-right font-mono text-slate-600">₹{cash.toFixed(2)}</Td>
          <Td className="text-right font-mono text-slate-600">₹{card.toFixed(2)}</Td>
          <Td className="text-right font-mono text-slate-600">₹{upi.toFixed(2)}</Td>
          <Td className="text-right font-mono text-slate-600">₹{gv.toFixed(2)}</Td>
          <Td className="text-center">
            {(() => {
              const isThisPrinting = reprintingBillNo === row.bill_no;
              const isAnyPrinting = Boolean(reprintingBillNo);
              return (
                <button
                  onClick={() => onReprint(row)}
                  disabled={isAnyPrinting}
                  className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-all inline-flex items-center justify-center shadow-2xs cursor-pointer"
                  title={isThisPrinting ? "Printing in progress..." : "Print Receipt"}
                >
                  {isThisPrinting ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Printer size={15} />
                  )}
                </button>
              );
            })()}
          </Td>
        </tr>
      );
    }
    if (isSyncTab) {
      return (
        <tr key={i} className={rowClass}>
          <Td className="font-mono font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
            {row.bill_no}
          </Td>
          <Td className="font-mono text-[11px] text-slate-600">{formattedDate}</Td>
          <Td className="font-mono font-bold text-slate-900 text-right">
            {formattedAmt}
          </Td>
          <Td className="text-center">{getStatusBadge(row.sync_status)}</Td>
          <Td className="text-center">
            <button
              onClick={() => onManualSync(row.bill_no)}
              disabled={row.sync_status === 2}
              className="p-1.5 bg-slate-900 text-white hover:bg-blue-600 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-all inline-flex items-center justify-center shadow-2xs cursor-pointer"
              title="Push to Server"
            >
              <UploadCloud size={15} />
            </button>
          </Td>
        </tr>
      );
    }
    if (isInvoiceTab) {
      const docTypeNum = Number(row.doc_type);
      const docTypeLabel =
        docTypeNum === 1
          ? "Retail Invoice (1)"
          : docTypeNum === 2
            ? "B2B Invoice (2)"
            : docTypeNum === 3
              ? "Sale Return (3)"
              : `Doc Type (${row.doc_type})`;

      return (
        <tr key={i} className={rowClass}>
          <Td className="font-semibold text-slate-800">
            {docTypeLabel}
          </Td>
          <Td className="text-slate-600 font-mono">{row.branch_code}</Td>
          <Td className="text-slate-600 text-center font-mono">
            {row.terminal_code}
          </Td>
          <Td className="text-slate-700 text-center font-mono">
            {row.fy_code}
          </Td>
          <Td className="font-bold text-slate-900 text-center font-mono">
            {row.current_number}
          </Td>
          <Td className="text-center">{getStatusBadge(row.sync_status)}</Td>
          <Td className="text-slate-500 text-right font-mono text-[11px]">{formattedDate}</Td>
          <Td className="text-center">
            <button
              onClick={onTriggerInvoiceSync}
              disabled={row.sync_status === 1 || isSyncing !== null}
              className="p-1.5 bg-slate-900 text-white hover:bg-blue-600 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-all inline-flex items-center justify-center shadow-2xs cursor-pointer"
              title="Push to Server"
            >
              <UploadCloud size={15} />
            </button>
          </Td>
        </tr>
      );
    }
    if (isDynamicTab) {
      return (
        <tr key={i} className={rowClass}>
          {dynamicKeys.map((key) => {
            const val = row[key];
            const isQty = activeTab === "stocks" && /stock.*qty|^qty$/i.test(key);
            return (
              <Td
                key={key}
                className={`whitespace-nowrap ${
                  isQty
                    ? "text-right font-mono font-bold text-slate-800"
                    : "text-slate-600"
                }`}
              >
                {typeof val === "object" && val !== null
                  ? JSON.stringify(val)
                  : String(val ?? "")}
              </Td>
            );
          })}
        </tr>
      );
    }
    return null;
  };

  const meta = MODULE_META[activeTab];
  const MetaIcon = meta?.icon;

  return (
    <div className="px-4 pt-4 pb-4 flex-1 overflow-hidden flex flex-col">
      {activeTab !== "syncActions" &&
        activeTab !== "comparisonData" &&
        activeTab !== "salesReport" &&
        activeTab !== "testPrint" && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 shrink-0">
            {/* LEFT: Module Title, Subtitle & Badge */}
            {meta ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-xl bg-slate-900 text-white shadow-2xs shrink-0">
                  <MetaIcon size={16} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-800 leading-none truncate">
                      {meta.title}
                    </h3>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 shrink-0">
                      {sortedData.length} records
                    </span>
                    {activeTab === "stocks" && (
                      <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 shrink-0 flex items-center gap-1 shadow-2xs">
                        <span>Total Stock Qty:</span>
                        <strong className="text-amber-900 font-extrabold">
                          {Number(totalStockQty.toFixed(3)).toLocaleString("en-IN")}
                        </strong>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                    {meta.subtitle}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex-1" />
            )}

            {/* RIGHT: Search Input & Export Actions */}
            <div className="flex items-center gap-2 shrink-0 justify-end">
              <div className="w-60 sm:w-72">
                <SearchInput
                  value={searchTerm}
                  onChange={onSearchChange}
                  placeholder={searchPlaceholder}
                />
              </div>
              {onSecureExport && (
                <button
                  onClick={handleAdminExport}
                  disabled={isExportingAdmin}
                  className="flex items-center gap-2 h-9 px-3 rounded-xl bg-slate-800 text-white text-xs font-medium hover:bg-slate-700 disabled:opacity-70 disabled:cursor-not-allowed transition-colors shadow-2xs shrink-0 cursor-pointer"
                  title="Export Encrypted Backup for Admin"
                >
                  {isExportingAdmin ? (
                    <Loader2 size={14} className="text-slate-300 animate-spin" />
                  ) : (
                    <Lock size={14} className="text-slate-300" />
                  )}
                  <span className="hidden sm:inline">
                    {isExportingAdmin ? "Exporting..." : "Admin Export"}
                  </span>
                </button>
              )}
              {onExport && (
                <button
                  onClick={onExport}
                  className="flex items-center gap-2 h-9 px-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors shadow-2xs shrink-0 cursor-pointer"
                >
                  <Download size={14} />
                  <span className="hidden sm:inline">Export</span>
                </button>
              )}
            </div>
          </div>
        )}
      <div
        ref={tableContainerRef}
        onScroll={handleTableScroll}
        className="flex-1 overflow-auto rounded-xl border border-slate-200/80 bg-white custom-scrollbar"
      >
        {activeTab === "syncActions" ? (
          <SyncActionsViewer
            syncActions={syncActionsList}
            isSyncing={isSyncing}
          />
        ) : activeTab === "comparisonData" ? (
          <ComparisonDataViewer
            data={data}
            isLoading={isLoading}
            isSearching={isSearching}
          />
        ) : activeTab === "salesReport" ? (
          <SalesReportViewer />
        ) : activeTab === "testPrint" ? (
          <TestPrintViewer />
        ) : (
          <table className="w-full text-left border-separate border-spacing-0">
            <thead>{renderTableHeader()}</thead>
            <tbody>
              {isLoading || isSearching ? (
                <tr>
                  <td colSpan={colSpan}>
                    <LoadingState isSearching={isSearching} />
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={colSpan}>
                    <EmptyState
                      isSearching={isSearching}
                      searchTerm={searchTerm}
                      onClearSearch={() => onSearchChange({ target: { value: "" } } as any)}
                      tabTitle={meta?.title}
                    />
                  </td>
                </tr>
              ) : (
                visibleData.map(renderTableRow)
              )}
            </tbody>
            {isBillTab && data.length > 0 && !isLoading && !isSearching && (
              <tfoot className="sticky bottom-0 z-10 bg-slate-900 text-white select-none shadow-md">
                <tr className="border-t-2 border-blue-500 font-bold">
                  <td colSpan={3} className="px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-100 whitespace-nowrap">
                    Total Summary ({data.length} bills)
                  </td>
                  <td className="px-4 py-3 text-center text-xs font-mono font-extrabold text-amber-300 whitespace-nowrap">
                    {totals.qty}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-mono font-extrabold text-emerald-400 whitespace-nowrap">
                    ₹{totals.grandTotal.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-mono font-extrabold text-slate-100 whitespace-nowrap">
                    ₹{totals.cash.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-mono font-extrabold text-blue-300 whitespace-nowrap">
                    ₹{totals.card.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-mono font-extrabold text-purple-300 whitespace-nowrap">
                    ₹{totals.upi.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-mono font-extrabold text-pink-300 whitespace-nowrap">
                    ₹{totals.gv.toFixed(2)}
                  </td>
                  <td className="px-4 py-3"></td>
                </tr>
              </tfoot>
            )}
          </table>
        )}
      </div>
      {activeTab !== "syncActions" &&
        activeTab !== "comparisonData" &&
        activeTab !== "salesReport" &&
        activeTab !== "testPrint" && (
          <div className="flex items-center justify-between px-4 py-2 border-t border-slate-200/90 bg-slate-900 text-slate-300 mt-auto shrink-0 select-none shadow-inner">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                Loaded <strong className="text-white font-mono">{Math.min(visibleCount, data.length)}</strong> of <strong className="text-blue-400 font-mono">{data.length}</strong> records
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              {visibleCount < data.length ? (
                <span className="inline-flex items-center gap-1.5 text-blue-400 font-medium text-[11px]">
                  <Loader2 size={12} className="animate-spin text-blue-400" /> Scroll down for more
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium text-[11px]">
                  ✓ All {data.length} records loaded
                </span>
              )}
            </div>
          </div>
        )}
    </div>
  );
}
