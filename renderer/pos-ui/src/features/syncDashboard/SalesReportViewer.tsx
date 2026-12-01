import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Search,
  Download,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Receipt,
  CreditCard,
  Printer,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";
import { useApi } from "../../hooks/useApi";
import InvoiceReceiptModal from "../../components/modals/InvoiceReceiptModal";
import { executePrintReceipt, formatDateDDMMYYYY } from "../../hooks/usePosPrinting";

interface SalesReportViewerProps {
  branchCode?: string;
}

const formatDateTimeIST = (
  dateStr: string | number | Date | null | undefined,
) => {
  if (!dateStr) return "—";
  if (typeof dateStr === "string") {
    const trimmed = dateStr.trim();
    if (!trimmed.endsWith("Z") && !/[+-]\d{2}:\d{2}$/.test(trimmed)) {
      const normalized = trimmed.replace(" ", "T");
      const d = new Date(normalized);
      if (!isNaN(d.getTime())) {
        return d.toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
      }
    }
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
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

const formatCurrency = (val: string | number | null | undefined) => {
  const num = Number(val || 0);
  if (isNaN(num)) return "₹0.00";
  return (
    "₹" +
    num.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
};

interface DetailCardItem {
  label: string;
  value: React.ReactNode;
  isMono?: boolean;
  isBold?: boolean;
  className?: string;
}

interface DetailCardProps {
  title: string;
  icon: React.ReactNode;
  items: DetailCardItem[];
}

const DetailCard: React.FC<DetailCardProps> = ({ title, icon, items }) => (
  <div className="bg-white p-3.5 rounded-xl shadow-2xs border border-slate-200/80 space-y-2 hover:border-slate-300 transition-all">
    <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
      <h6 className="font-bold text-slate-700 text-[10px] uppercase tracking-wider flex items-center gap-1.5">
        {icon}
        {title}
      </h6>
    </div>
    {items.map((item, index) => (
      <div
        key={index}
        className={`flex justify-between text-slate-600 text-[11px] ${
          item.label.startsWith("---") ? "border-t border-slate-100 pt-1.5" : ""
        }`}
      >
        <span>{item.label.replace("---", "")}</span>
        <span
          className={`${item.isMono ? "font-mono" : ""} ${item.isBold ? "font-bold" : "font-semibold"} text-slate-800 ${item.className || ""}`}
        >
          {item.value}
        </span>
      </div>
    ))}
  </div>
);

export default function SalesReportViewer({
  branchCode: propBranchCode,
}: SalesReportViewerProps) {
  const { get, post } = useApi();

  const formatDateToYYYYMMDD = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getTodayDate = () => {
    return formatDateToYYYYMMDD(new Date());
  };

  // Filter State
  const [fromDate, setFromDate] = useState(getTodayDate());
  const [toDate, setToDate] = useState(getTodayDate());
  const [invoiceFrom, setInvoiceFrom] = useState("");
  const [invoiceTo, setInvoiceTo] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");

  // Data & Table State
  const [reportData, setReportData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [limit, setLimit] = useState(25);

  // Line Items Modal State
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [modalItems, setModalItems] = useState<any[]>([]);
  const [modalPayments, setModalPayments] = useState<any[]>([]);
  const [isItemsModalOpen, setIsItemsModalOpen] = useState(false);
  const [isItemsLoading, setIsItemsLoading] = useState(false);
  const [reprintingInvoiceNo, setReprintingInvoiceNo] = useState<string | null>(null);

  const handleLiveReprint = useCallback(
    async (row: any) => {
      const invoiceNoVal = row?.invoice_no || row?.bill_no;
      if (!invoiceNoVal) {
        toast.error("Invalid invoice number for reprint");
        return;
      }

      setReprintingInvoiceNo(invoiceNoVal);
      const toastId = toast.loading(`Fetching API items for ${invoiceNoVal}...`);

      try {
        const activeBranch =
          row.branch_code ||
          propBranchCode ||
          localStorage.getItem("branch_code") ||
          "5003";

        const endpoint = `sale-report/${encodeURIComponent(invoiceNoVal)}/items`;
        const params = { branch_code: activeBranch };

        console.log(`Fetching line items for live reprint: ${invoiceNoVal}`, params);
        const res = await get<any>(endpoint, params);

        let apiItems: any[] = [];
        let header = row;

        if (!res.error && res.data) {
          const resData = res.data;
          if (Array.isArray(resData)) {
            apiItems = resData;
          } else if (resData && typeof resData === "object") {
            if (resData.header) header = resData.header;
            if (Array.isArray(resData.items)) apiItems = resData.items;
            else if (Array.isArray(resData.data)) apiItems = resData.data;
          }
        }

        const cart = (apiItems || []).map((item: any) => {
          const itemCode =
            item.itemCode ||
            item.item_code ||
            item.ItemCode ||
            item.sku_code ||
            "";
          const printDesc =
            item.printDesc ||
            item.print_desc ||
            item.itemName ||
            item.item_name ||
            item.description ||
            itemCode ||
            "Item";
          const qty = Number(item.qty || item.quantity || item.total_qty || 1);
          const mrp = Number(item.mrp || item.gross_price || item.unit_price || 0);
          const discount = Number(item.discount || item.discount_amount || item.disc || 0);
          const taxable = Number(item.taxable_amount || item.taxable || 0);
          const cgst = Number(item.cgst_amount || 0);
          const sgst = Number(item.sgst_amount || 0);
          const igst = Number(item.igst_amount || 0);
          const taxAmt = Number(item.tax_amount || (cgst + sgst + igst) || 0);
          const subtotal = Number(item.subtotal || item.total_amount || item.net_amount || (taxable + taxAmt) || 0);

          let price = mrp;
          if (!price || price === 0) {
            if (qty > 0 && subtotal > 0) {
              price = (subtotal + discount) / qty;
            } else if (qty > 0 && taxable > 0) {
              price = (taxable + taxAmt + discount) / qty;
            }
          }

          let taxPercent = Number(
            item.tax_percent ||
            item.tax_rate ||
            item.gst_percent ||
            item.gst_rate ||
            item.gst ||
            0,
          );
          if (!taxPercent || taxPercent === 0) {
            if (taxable > 0 && taxAmt > 0) {
              taxPercent = Math.round((taxAmt / taxable) * 100);
            } else {
              taxPercent = 5;
            }
          }

          const hsn_code = item.hsn_code ? String(item.hsn_code).split(".")[0] : "";

          const totalLineDiscount =
            discount + Number(item.coupon_discount_amt || 0);

          return {
            ...item,
            itemCode,
            itemName: item.itemName || item.item_name || printDesc,
            printDesc,
            qty,
            price,
            discount: totalLineDiscount,
            isDiscountTotal: true,
            subtotal:
              subtotal > 0
                ? subtotal
                : Math.max(0, price * qty - totalLineDiscount),
            tax: taxPercent,
            hsn_code,
          };
        });

        const isB2B = Boolean(
          (invoiceNoVal || "").startsWith("B") ||
          String(row.doc_type || header.doc_type) === "2"
        );

        const totalQty = Number(
          row.total_qty ||
          header.total_qty ||
          cart.reduce((a: number, c: any) => a + c.qty, 0),
        );
        const totalDiscount = Number(
          row.total_discount ||
          header.total_discount ||
          0,
        );
        const taxableValue = Number(
          row.taxable_amount ||
          header.taxable_amount ||
          0,
        );
        const totalTax = Number(
          row.tax_amount ||
          header.tax_amount ||
          0,
        );
        const roundOff = Number(
          row.round_off ||
          header.round_off ||
          0,
        );
        const grandTotal = Number(
          row.total_amount ||
          header.total_amount ||
          0,
        );
        const grossAmount = cart.length > 0
          ? cart.reduce((a: number, c: any) => a + (c.price * c.qty), 0)
          : (taxableValue + totalTax + totalDiscount);

        const isSaleReturn =
          header.doc_type === "3" ||
          header.doc_type === 3 ||
          invoiceNoVal.startsWith("R") ||
          header.mod === "Return" ||
          row.doc_type === "3" ||
          row.doc_type === 3;
        const reprintData = {
          isReprint: true,
          isSaleReturn,
          doc_type: isSaleReturn ? 3 : isB2B ? 2 : 1,
          storeDetails: {
            name: "MARKET NINETY NINE PVT LTD.",
            address: row.branch_address || header.branch_address || "Pacific Mall, Jasola, New Delhi",
            phone: "011-47366100",
            gstin: "07AAACA1234A1Z5",
            cin: "U18204DL2008PTC175779",
          },
          billDetails: {
            billNo: invoiceNoVal,
            date: formatDateDDMMYYYY(row.pos_bill_saved_at || row.created_at || header.pos_bill_saved_at || new Date()),
            cashier: row.cashier_name || header.cashier_name || "Cashier",
            customerName: row.customer_name || header.customer_name || "Walk-in",
            customerMobile: row.customer_mobile || header.customer_mobile || "",
            paymentMode: Number(row.cash_amount || 0) > 0 ? "cash" : Number(row.card_amount || 0) > 0 ? "card" : Number(row.upi_amount || 0) > 0 ? "upi" : "cash",
            customerGstin: row.customer_gstin || header.customer_gstin || "",
            isB2B,
            isSaleReturn,
            doc_type: isSaleReturn ? 3 : isB2B ? 2 : 1,
            company_name: row.company_name || header.company_name || "",
            gst_address: row.gst_address || header.gst_address || "",
            isReprint: true,
          },
          cart,
          totals: {
            totalQty,
            grossAmount,
            totalDiscount,
            taxableValue,
            totalTax,
            roundOff,
            grandTotal,
            amountReceived: grandTotal,
            balance: 0,
          },
        };

        toast.loading("Printing thermal receipt...", { id: toastId });
        const result = await executePrintReceipt(reprintData);
        if (result?.status === "success") {
          toast.success(`Receipt ${invoiceNoVal} printed successfully`, { id: toastId });
        } else {
          toast.error(result?.message || "Failed to print receipt", { id: toastId });
        }
      } catch (err: any) {
        console.error("Live reprint error:", err);
        toast.error(`Reprint failed: ${err.message || err}`, { id: toastId });
      } finally {
        setReprintingInvoiceNo(null);
      }
    },
    [propBranchCode, get],
  );

  const fetchSalesReport = useCallback(
    async (showToast: boolean = false) => {
      setIsLoading(true);
      try {
        const activeBranchCode =
          propBranchCode || localStorage.getItem("branch_code") || "";

        const payload: any = {
          branch_code: activeBranchCode,
          from_date: fromDate,
          to_date: toDate,
          cashier_id: "",
        };

        if (invoiceFrom && !isNaN(Number(invoiceFrom))) {
          payload.invoice_from = Number(invoiceFrom);
        }
        if (invoiceTo && !isNaN(Number(invoiceTo))) {
          payload.invoice_to = Number(invoiceTo);
        }
        if (invoiceNo && invoiceNo.trim()) {
          payload.invoice_no = invoiceNo.trim();
        }

        console.log("Fetching Sales Report with payload:", payload);

        let res = await get<any>("sale-report/summary", payload);

        if (res.error) {
          console.warn("GET request failed, trying POST fallback:", res.error);
          const postRes = await post<any>("sale-report/summary", payload);
          if (!postRes.error) {
            res = postRes;
          }
        }

        if (res.error) {
          toast.error(`Sales Report API error: ${res.error}`);
          setReportData([]);
        } else {
          const responseData = res.data;
          let items: any[] = [];

          if (Array.isArray(responseData)) {
            items = responseData;
          } else if (responseData && typeof responseData === "object") {
            if (Array.isArray(responseData.data)) {
              items = responseData.data;
            } else if (Array.isArray(responseData.sales)) {
              items = responseData.sales;
            } else if (Array.isArray(responseData.report)) {
              items = responseData.report;
            } else if (Array.isArray(responseData.summary)) {
              items = responseData.summary;
            }
          }

          setReportData(items);
          setCurrentPage(1);
          if (showToast) {
            if (items.length > 0) {
              toast.success(`Loaded ${items.length} sales report record(s)`);
            } else {
              toast.success("Sales report fetched (0 records found)");
            }
          }
        }
      } catch (err: any) {
        console.error("Sales Report error:", err);
        toast.error(`Failed to fetch report: ${err.message || err}`);
        setReportData([]);
      } finally {
        setIsLoading(false);
      }
    },
    [
      propBranchCode,
      fromDate,
      toDate,
      invoiceFrom,
      invoiceTo,
      invoiceNo,
      get,
      post,
    ],
  );

  const handleInvoiceClick = async (row: any) => {
    const invoiceNoVal = row.invoice_no || row.bill_no;
    if (!invoiceNoVal) return;

    setSelectedInvoice(row);
    setModalItems([]);
    setModalPayments([]);
    setIsItemsModalOpen(true);
    setIsItemsLoading(true);

    try {
      const activeBranch =
        row.branch_code ||
        propBranchCode ||
        localStorage.getItem("branch_code") ||
        "5003";
      const endpoint = `sale-report/${encodeURIComponent(invoiceNoVal)}/items`;
      const params = { branch_code: activeBranch };

      console.log(
        `Fetching items for invoice ${invoiceNoVal} with params:`,
        params,
      );
      const res = await get<any>(endpoint, params);

      if (res.error) {
        toast.error(`Error loading items: ${res.error}`);
        setModalItems([]);
        setModalPayments([]);
      } else {
        const resData = res.data;
        console.log("Invoice items API response:", resData);

        if (Array.isArray(resData)) {
          setModalItems(resData);
        } else if (resData && typeof resData === "object") {
          if (resData.header) {
            setSelectedInvoice(resData.header);
          }
          if (Array.isArray(resData.items)) {
            setModalItems(resData.items);
          } else if (Array.isArray(resData.data)) {
            setModalItems(resData.data);
          }

          if (Array.isArray(resData.payments)) {
            setModalPayments(resData.payments);
          }
        }
      }
    } catch (err: any) {
      console.error("Failed to fetch invoice items:", err);
      toast.error("Failed to load invoice item details");
    } finally {
      setIsItemsLoading(false);
    }
  };

  useEffect(() => {
    fetchSalesReport(false);
  }, []);

  const handleResetFilters = () => {
    setFromDate(getTodayDate());
    setToDate(getTodayDate());
    setInvoiceFrom("");
    setInvoiceTo("");
    setInvoiceNo("");
    setSearchQuery("");
    fetchSalesReport(true);
  };

  // Local client-side search filtering across ALL fields
  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return reportData;
    const q = searchQuery.toLowerCase().trim();
    return reportData.filter((row) => {
      const invoice = String(row.invoice_no || row.bill_no || "").toLowerCase();
      const erpInv = String(row.erp_invoice_no || "").toLowerCase();
      const cashier = String(row.cashier_name || "").toLowerCase();
      const userId = String(row.user_id || "").toLowerCase();
      const branch = String(row.branch_code || "").toLowerCase();
      const terminal = String(row.terminal_code || "").toLowerCase();
      const printStat = String(row.print_status || "").toLowerCase();
      const syncStat = String(row.sync_status || "").toLowerCase();
      const totalAmt = String(row.total_amount || "").toLowerCase();

      return (
        invoice.includes(q) ||
        erpInv.includes(q) ||
        cashier.includes(q) ||
        userId.includes(q) ||
        branch.includes(q) ||
        terminal.includes(q) ||
        printStat.includes(q) ||
        syncStat.includes(q) ||
        totalAmt.includes(q)
      );
    });
  }, [reportData, searchQuery]);

  // Compute footer summary totals for filtered rows
  const footerTotals = useMemo(() => {
    let totalQty = 0;
    let taxableAmt = 0;
    let discountAmt = 0;
    let taxAmt = 0;
    let grandTotalAmt = 0;
    let cashTotal = 0;
    let cardTotal = 0;
    let upiTotal = 0;

    filteredRows.forEach((row) => {
      totalQty += Number(row.total_qty || 0);
      taxableAmt += Number(row.taxable_amount || 0);
      discountAmt += Number(row.total_discount || 0);
      taxAmt += Number(row.tax_amount || 0);
      grandTotalAmt += Number(row.total_amount || 0);
      cashTotal += Number(row.cash_amount || 0);
      cardTotal += Number(row.card_amount || 0);
      upiTotal += Number(row.upi_amount || 0);
    });

    return {
      totalQty,
      taxableAmt,
      discountAmt,
      taxAmt,
      grandTotalAmt,
      cashTotal,
      cardTotal,
      upiTotal,
    };
  }, [filteredRows]);

  // Table Pagination
  const totalRows = filteredRows.length;
  const totalPages =
    limit === 0 ? 1 : Math.max(1, Math.ceil(totalRows / limit));
  const paginatedRows = useMemo(() => {
    if (limit === 0) return filteredRows;
    const start = (currentPage - 1) * limit;
    return filteredRows.slice(start, start + limit);
  }, [filteredRows, currentPage, limit]);

  const toggleRowExpand = (id: string) => {
    setExpandedRowId((prev) => (prev === id ? null : id));
  };

  // Full CSV Export covering all 28 API fields
  const handleExportCSV = () => {
    if (filteredRows.length === 0) {
      toast.error("No data available to export");
      return;
    }
    try {
      const headers = [
        "Invoice No",
        "ERP Invoice No",
        "Terminal",
        "Saved At",
        "Branch Code",
        "User ID",
        "Cashier Name",
        "Doc Type",
        "Total Qty",
        "SKU Count",
        "Taxable Amount",
        "Total Discount",
        "Round Off",
        "Total CGST",
        "Total SGST",
        "Total IGST",
        "Tax Amount",
        "Total Amount",
        "Print Status",
        "Print Count",
        "Sync Status",
        "CN Status",
        "Ref Invoice No",
        "Cash Amount",
        "Card Amount",
        "UPI Amount",
        "Credit Amount",
        "Cheque Amount",
      ];

      const csvRows = filteredRows.map((row) => [
        row.invoice_no || "—",
        row.erp_invoice_no || "—",
        row.terminal_code || "—",
        row.pos_bill_saved_at || "—",
        row.branch_code || "—",
        row.user_id || "—",
        row.cashier_name || "—",
        row.doc_type || "—",
        row.total_qty || "0",
        row.sku_count || "0",
        row.taxable_amount || "0.00",
        row.total_discount || "0.00",
        row.round_off || "0.00",
        row.total_cgst || "0.00",
        row.total_sgst || "0.00",
        row.total_igst || "0.00",
        row.tax_amount || "0.00",
        row.total_amount || "0.00",
        row.print_status || "—",
        row.print_count || "0",
        row.sync_status || "0",
        row.cn_status || "0",
        row.ref_invoice_no || "—",
        row.cash_amount || "0.00",
        row.card_amount || "0.00",
        row.upi_amount || "0.00",
        row.credit_amount || "0.00",
        row.cheque_amount || "0.00",
      ]);

      const csvContent =
        "data:text/csv;charset=utf-8," +
        [
          headers.join(","),
          ...csvRows.map((e) => e.map((val) => `"${val}"`).join(",")),
        ].join("\n");

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute(
        "download",
        `Sales_Summary_Report_${fromDate}_to_${toDate}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Complete Sales Report exported to CSV");
    } catch (err: any) {
      toast.error(`Export failed: ${err.message}`);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-2.5 p-3 overflow-hidden bg-slate-50/50">
      {/* UNIFIED MODERN DATA PANEL (Integrated Toolbar & Table) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm flex-1 flex flex-col overflow-hidden">
        {/* Integrated Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-white border-b border-slate-200/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <h5 className="text-xs font-extrabold text-slate-800 tracking-tight">
              Sales Summary Report
            </h5>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/80">
              {filteredRows.length} Records
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Search Input */}
            <div className="relative w-52">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search invoices, cashier..."
                className="w-full h-7.5 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 pl-7 text-[11px] font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1.5 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
              />
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
            </div>

            {/* Export CSV */}
            <button
              onClick={handleExportCSV}
              disabled={reportData.length === 0}
              className="h-7.5 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-[11px] font-bold hover:bg-slate-50 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Download size={13} /> Export CSV
            </button>
          </div>
        </div>

        {/* Integrated Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-slate-50/70 border-b border-slate-200/70 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider pr-1 border-r border-slate-200">
              <Filter size={12} className="text-blue-600" />
              <span>Filters</span>
            </div>

            {/* From Date */}
            <div className="flex items-center gap-1 bg-white border border-slate-200/90 rounded-md px-2 py-0.5 shadow-2xs hover:border-slate-300 transition-colors">
              <Calendar size={12} className="text-slate-400 shrink-0" />
              <span className="text-[10px] font-bold text-slate-500">
                From:
              </span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="bg-transparent text-[11px] font-semibold text-slate-700 focus:outline-none cursor-pointer"
              />
            </div>

            {/* To Date */}
            <div className="flex items-center gap-1 bg-white border border-slate-200/90 rounded-md px-2 py-0.5 shadow-2xs hover:border-slate-300 transition-colors">
              <Calendar size={12} className="text-slate-400 shrink-0" />
              <span className="text-[10px] font-bold text-slate-500">To:</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="bg-transparent text-[11px] font-semibold text-slate-700 focus:outline-none cursor-pointer"
              />
            </div>

            {/* Inv Range From */}
            <div className="flex items-center gap-1 bg-white border border-slate-200/90 rounded-md px-2 py-0.5 shadow-2xs hover:border-slate-300 transition-colors">
              <span className="text-[10px] font-bold text-slate-500">
                Inv From:
              </span>
              <input
                type="number"
                value={invoiceFrom}
                onChange={(e) => setInvoiceFrom(e.target.value)}
                placeholder="1"
                className="w-12 bg-transparent text-[11px] font-semibold text-slate-700 focus:outline-none"
              />
            </div>

            {/* Inv Range To */}
            <div className="flex items-center gap-1 bg-white border border-slate-200/90 rounded-md px-2 py-0.5 shadow-2xs hover:border-slate-300 transition-colors">
              <span className="text-[10px] font-bold text-slate-500">
                Inv To:
              </span>
              <input
                type="number"
                value={invoiceTo}
                onChange={(e) => setInvoiceTo(e.target.value)}
                placeholder="1000"
                className="w-12 bg-transparent text-[11px] font-semibold text-slate-700 focus:outline-none"
              />
            </div>

            {/* Specific Inv No */}
            <div className="flex items-center gap-1 bg-white border border-slate-200/90 rounded-md px-2 py-0.5 shadow-2xs hover:border-slate-300 transition-colors">
              <span className="text-[10px] font-bold text-slate-500">
                Inv No:
              </span>
              <input
                type="text"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                placeholder="INV000123"
                className="w-24 bg-transparent text-[11px] font-semibold text-slate-700 focus:outline-none uppercase"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleResetFilters}
              className="h-7.5 px-2.5 rounded-md text-[11px] font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 active:scale-[0.98] transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <RefreshCw size={12} /> Reset
            </button>
            <button
              onClick={() => fetchSalesReport(true)}
              disabled={isLoading}
              className="h-7.5 px-3 rounded-md text-[11px] font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition-all shadow-2xs disabled:opacity-50 flex items-center gap-1 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 size={12} className="animate-spin" /> Fetching...
                </>
              ) : (
                <>
                  <Search size={12} /> Fetch Report
                </>
              )}
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <table className="w-full text-left border-separate border-spacing-0">
            <thead className="sticky top-0 z-10 bg-slate-900 shadow-xs">
              <tr>
                <th className="w-5 px-1 py-2 border-b border-slate-700 bg-slate-900"></th>
                <th className="px-1.5 sm:px-2 py-2 font-extrabold text-[9.5px] sm:text-[10px] text-slate-300 border-b border-slate-700 uppercase tracking-wider">
                  POS Invoice / ERP No
                </th>
                <th className="px-1.5 sm:px-2 py-2 font-extrabold text-[9.5px] sm:text-[10px] text-slate-300 border-b border-slate-700 uppercase tracking-wider">
                  Saved Date & Time
                </th>
                <th className="px-1.5 sm:px-2 py-2 font-extrabold text-[9.5px] sm:text-[10px] text-slate-300 border-b border-slate-700 uppercase tracking-wider text-center">
                  Branch / Term
                </th>
                <th className="px-1.5 sm:px-2 py-2 font-extrabold text-[9.5px] sm:text-[10px] text-slate-300 border-b border-slate-700 uppercase tracking-wider">
                  Cashier Name
                </th>
                <th className="px-1.5 sm:px-2 py-2 font-extrabold text-[9.5px] sm:text-[10px] text-slate-300 border-b border-slate-700 uppercase tracking-wider text-center">
                  Qty (SKU)
                </th>
                <th className="px-1.5 sm:px-2 py-2 font-extrabold text-[9.5px] sm:text-[10px] text-slate-300 border-b border-slate-700 uppercase tracking-wider text-right">
                  Taxable
                </th>
                <th className="px-1.5 sm:px-2 py-2 font-extrabold text-[9.5px] sm:text-[10px] text-slate-300 border-b border-slate-700 uppercase tracking-wider text-right">
                  Discount
                </th>
                <th className="px-1.5 sm:px-2 py-2 font-extrabold text-[9.5px] sm:text-[10px] text-slate-300 border-b border-slate-700 uppercase tracking-wider text-right">
                  Tax Amt
                </th>
                <th className="px-1.5 sm:px-2 py-2 font-extrabold text-[9.5px] sm:text-[10px] text-slate-300 border-b border-slate-700 uppercase tracking-wider text-right">
                  Grand Total
                </th>
                <th className="px-1.5 sm:px-2 py-2 font-extrabold text-[9.5px] sm:text-[10px] text-slate-300 border-b border-slate-700 uppercase tracking-wider text-center">
                  Payment Mode
                </th>
                <th className="px-1.5 sm:px-2 py-2 font-bold text-[9.5px] sm:text-[10px] text-slate-400 border-b border-slate-700 uppercase tracking-wider text-center">
                  Sync Status
                </th>
                <th className="px-1.5 sm:px-2 py-2 font-bold text-[9.5px] sm:text-[10px] text-slate-400 border-b border-slate-700 uppercase tracking-wider text-center">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={13}
                    className="px-4 py-16 text-center text-slate-500 font-medium"
                  >
                    <div className="flex items-center justify-center gap-2 text-xs">
                      <Loader2
                        size={18}
                        className="animate-spin text-blue-600"
                      />
                      Loading sales summary report...
                    </div>
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={13}
                    className="px-4 py-16 text-center text-slate-400 text-xs font-medium"
                  >
                    No sales report records found matching filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row, idx) => {
                  const rowId = row.invoice_no || `row_${idx}`;
                  const isExpanded = expandedRowId === rowId;
                  const hasCash = Number(row.cash_amount || 0) > 0;
                  const hasCard = Number(row.card_amount || 0) > 0;
                  const hasUpi = Number(row.upi_amount || 0) > 0;
                  const hasCredit = Number(row.credit_amount || 0) > 0;
                  const hasOtherCredit = Number(row.cheque_amount || 0) > 0;
                  const hasCheque = Number(row.cheque_amount || 0) > 0;

                  return (
                    <React.Fragment key={rowId}>
                      <tr
                        onClick={() => toggleRowExpand(rowId)}
                        className={`border-b border-slate-100 hover:bg-blue-50/60 transition-colors text-[11px] cursor-pointer group ${
                          isExpanded ? "bg-blue-50/80" : ""
                        }`}
                      >
                        {/* Expand Icon */}
                        <td className="px-1.5 py-2 text-center text-slate-400">
                          {isExpanded ? (
                            <ChevronUp size={13} className="text-blue-600" />
                          ) : (
                            <ChevronDown size={13} />
                          )}
                        </td>

                        {/* Invoice & ERP No (Clickable Hyperlink to Tax Invoice Receipt Modal) */}
                        <td
                          className="px-1.5 sm:px-2 py-1.5 sm:py-2 font-mono font-bold text-slate-900 text-[11px]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => handleInvoiceClick(row)}
                            className="font-mono font-bold text-blue-600 group-hover:text-blue-700 hover:underline cursor-pointer text-left focus:outline-none"
                            title="Click to view Tax Invoice Receipt & items"
                          >
                            {row.invoice_no || "—"}
                          </button>
                          {row.erp_invoice_no && (
                            <div className="text-[9.5px] text-slate-500 font-normal">
                              ERP: {row.erp_invoice_no}
                            </div>
                          )}
                        </td>

                        {/* Saved At */}
                        <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-slate-600 font-medium text-[11px]">
                          {formatDateTimeIST(
                            row.pos_bill_saved_at ||
                              row.created_at ||
                              row.bill_date ||
                              row.saved_at ||
                              row.invoice_date ||
                              row.time,
                          )}
                        </td>

                        {/* Branch / Terminal */}
                        <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-center text-slate-700 text-[11px]">
                          <span className="font-bold text-slate-800">
                            {row.branch_code || "—"}
                          </span>
                          {row.terminal_code && (
                            <span className="ml-1 text-[9px] font-bold px-1 py-0.2 rounded bg-slate-100 text-slate-600">
                              T:{row.terminal_code}
                            </span>
                          )}
                        </td>

                        {/* Cashier Name & ID */}
                        <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-slate-700 font-medium text-[11px]">
                          <div>{row.cashier_name || "—"}</div>
                          {row.user_id && (
                            <div className="text-[9.5px] text-slate-400">
                              ID: {row.user_id}
                            </div>
                          )}
                        </td>

                        {/* Qty & SKU */}
                        <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-center font-bold text-slate-800 text-[11px]">
                          <div>{row.total_qty || 0}</div>
                          {row.sku_count && (
                            <div className="text-[9.5px] font-normal text-slate-500">
                              {row.sku_count} SKU
                            </div>
                          )}
                        </td>

                        {/* Taxable Amount */}
                        <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-right font-medium text-slate-700 text-[11px]">
                          {formatCurrency(row.taxable_amount)}
                        </td>

                        {/* Discount Amount */}
                        <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-right font-medium text-amber-700 text-[11px]">
                          {formatCurrency(row.total_discount)}
                        </td>

                        {/* Tax Amount */}
                        <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-right font-medium text-slate-700 text-[11px]">
                          {formatCurrency(row.tax_amount)}
                        </td>

                        {/* Grand Total */}
                        <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-right font-bold text-slate-900 text-[11px]">
                          {formatCurrency(row.total_amount)}
                        </td>

                        {/* Payment Breakdown Badge */}
                        <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-center">
                          <div className="flex flex-wrap items-center justify-center gap-0.5">
                            {hasCash && (
                              <span className="px-1 py-0.2 rounded text-[9.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                                Cash
                              </span>
                            )}
                            {hasCard && (
                              <span className="px-1 py-0.2 rounded text-[9.5px] font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
                                Card
                              </span>
                            )}
                            {hasUpi && (
                              <span className="px-1 py-0.2 rounded text-[9.5px] font-bold bg-purple-50 text-purple-700 border border-purple-200/60">
                                UPI
                              </span>
                            )}
                            {hasCredit && (
                              <span className="px-1 py-0.2 rounded text-[9.5px] font-bold bg-amber-50 text-amber-700 border border-amber-200/60">
                                Credit
                              </span>
                            )}
                            {hasCheque && (
                              <span className="px-1 py-0.2 rounded text-[9.5px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                Cheque
                              </span>
                            )}
                            {!hasCash &&
                              !hasCard &&
                              !hasUpi &&
                              !hasCredit &&
                              !hasOtherCredit && (
                                <span className="text-slate-400">—</span>
                              )}
                          </div>
                        </td>

                        {/* Sync Status Badge */}
                        <td className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-center">
                          {String(row.sync_status) === "1" ? (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full text-[9.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 size={10} /> Synced
                            </span>
                          ) : String(row.sync_status) === "-1" ? (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full text-[9.5px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <AlertCircle size={10} /> Failed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full text-[9.5px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock size={10} /> Pending
                            </span>
                          )}
                        </td>

                        {/* Live Reprint Action Button */}
                        <td
                          className="px-1.5 sm:px-2 py-1.5 sm:py-2 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => handleLiveReprint(row)}
                            disabled={
                              reprintingInvoiceNo ===
                              (row.invoice_no || row.bill_no)
                            }
                            className="h-6 px-2.5 rounded-md bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-[10px] inline-flex items-center gap-1 transition-all cursor-pointer shadow-2xs disabled:opacity-50"
                            title="Fetch line-wise items from API and reprint tax invoice"
                          >
                            {reprintingInvoiceNo ===
                            (row.invoice_no || row.bill_no) ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <Printer size={11} />
                            )}
                            <span>Reprint</span>
                          </button>
                        </td>
                      </tr>

                      {/* EXPANDABLE DETAIL DRAWER ROW */}
                      {isExpanded && (
                        <tr className="bg-slate-100/80 border-b border-slate-200">
                          <td colSpan={13} className="p-3 bg-slate-50/50">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-[11px]">
                              <DetailCard
                                title="Tax Breakdown"
                                icon={
                                  <Receipt
                                    size={13}
                                    className="text-blue-600"
                                  />
                                }
                                items={[
                                  {
                                    label: "CGST",
                                    value: formatCurrency(row.total_cgst),
                                  },
                                  {
                                    label: "SGST",
                                    value: formatCurrency(row.total_sgst),
                                  },
                                  {
                                    label: "IGST",
                                    value: formatCurrency(row.total_igst),
                                  },
                                  {
                                    label: "---Round Off",
                                    value: row.round_off || "0.00",
                                    isMono: true,
                                  },
                                ]}
                              />
                              <DetailCard
                                title="Payment Details"
                                icon={
                                  <CreditCard
                                    size={13}
                                    className="text-emerald-600"
                                  />
                                }
                                items={[
                                  {
                                    label: "Cash",
                                    value: formatCurrency(row.cash_amount),
                                  },
                                  {
                                    label: "Card",
                                    value: formatCurrency(row.card_amount),
                                  },
                                  {
                                    label: "UPI",
                                    value: formatCurrency(row.upi_amount),
                                  },
                                  {
                                    label: "---Credit/Cheque",
                                    value: formatCurrency(
                                      Number(row.credit_amount || 0) +
                                        Number(row.cheque_amount || 0),
                                    ),
                                  },
                                ]}
                              />
                              <DetailCard
                                title="System & Printing"
                                icon={
                                  <Printer
                                    size={13}
                                    className="text-indigo-600"
                                  />
                                }
                                items={[
                                  {
                                    label: "Print Status",
                                    value: row.print_status || "—",
                                    className: "capitalize",
                                  },
                                  {
                                    label: "Print Count",
                                    value: row.print_count || "0",
                                  },
                                  {
                                    label: "Doc Type",
                                    value: row.doc_type || "1",
                                    isMono: true,
                                  },
                                ]}
                              />
                              <DetailCard
                                title="CN & References"
                                icon={
                                  <FileText
                                    size={13}
                                    className="text-amber-600"
                                  />
                                }
                                items={[
                                  {
                                    label: "CN Status",
                                    value: row.cn_status || "0",
                                  },
                                  {
                                    label: "Ref Invoice No",
                                    value: row.ref_invoice_no || "None",
                                    isMono: true,
                                  },
                                  {
                                    label: "---ERP Inv No",
                                    value: row.erp_invoice_no || "—",
                                    isMono: true,
                                  },
                                ]}
                              />
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>

            {/* STICKY FOOTER TOTALS */}
            {filteredRows.length > 0 && !isLoading && (
              <tfoot className="sticky bottom-0 z-10 bg-slate-900 border-t-2 border-blue-500 font-bold text-[11px] text-white shadow-md">
                <tr>
                  <td
                    colSpan={5}
                    className="px-3 py-2.5 font-extrabold uppercase tracking-wider text-slate-100"
                  >
                    Total Summary ({filteredRows.length} Invoices)
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono font-extrabold text-amber-300">
                    {footerTotals.totalQty}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-extrabold text-slate-200">
                    {formatCurrency(footerTotals.taxableAmt)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-extrabold text-amber-300">
                    {formatCurrency(footerTotals.discountAmt)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-extrabold text-slate-200">
                    {formatCurrency(footerTotals.taxAmt)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-extrabold text-emerald-400 text-xs">
                    {formatCurrency(footerTotals.grandTotalAmt)}
                  </td>
                  <td
                    colSpan={3}
                    className="px-3 py-2.5 text-center text-[11px] font-mono text-slate-300 whitespace-nowrap"
                  >
                    <span className="font-extrabold text-emerald-400">
                      Cash: {formatCurrency(footerTotals.cashTotal)}
                    </span>
                    <span className="mx-2 text-slate-600">|</span>
                    <span className="font-extrabold text-blue-400">
                      Card: {formatCurrency(footerTotals.cardTotal)}
                    </span>
                    <span className="mx-2 text-slate-600">|</span>
                    <span className="font-extrabold text-purple-400">
                      UPI: {formatCurrency(footerTotals.upiTotal)}
                    </span>
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* COMPACT PAGINATION FOOTER */}
        <div className="flex items-center justify-between px-3.5 py-2 border-t border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-600 font-medium">
              Showing {limit === 0 ? 1 : (currentPage - 1) * limit + 1} to{" "}
              {limit === 0
                ? totalRows
                : Math.min(currentPage * limit, totalRows)}{" "}
              of {totalRows} records
            </span>
            <div className="flex items-center gap-1 text-[11px] text-slate-600 font-medium">
              <span>Rows per page:</span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="h-6 px-1.5 rounded bg-white border border-slate-200 text-[11px] font-bold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={0}>All</option>
              </select>
            </div>
          </div>

          {totalPages > 1 && limit > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1 rounded bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 transition cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="text-[11px] font-bold text-slate-700 px-1.5">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="p-1 rounded bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 transition cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SALES REPORT INVOICE DETAILS MODAL */}
      <InvoiceReceiptModal
        show={isItemsModalOpen}
        onClose={() => setIsItemsModalOpen(false)}
        invoiceData={selectedInvoice}
        items={modalItems}
        payments={modalPayments}
        isLoading={isItemsLoading}
        onReprint={() => handleLiveReprint(selectedInvoice)}
      />
    </div>
  );
}
