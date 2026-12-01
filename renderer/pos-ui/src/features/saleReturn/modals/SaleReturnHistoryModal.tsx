import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  X,
  Search,
  Package,
  CheckCircle2,
  IndianRupee,
  CreditCard,
  Check,
} from "lucide-react";
import { useApi } from "../../../hooks/useApi";
import { validateSaleReturnHistoryResponse } from "../../../core/utils/schemaValidators";

export interface ReturnSearchItem {
  id?: string | number;
  invoice_no?: string;
  invoice?: string;
  bill_no?: string;
  inv_no?: string;
  invoice_date?: string;
  created_at?: string;
  date?: string;
  bill_date?: string;
  item_code?: string;
  itemCode?: string;
  code?: string;
  item_name?: string;
  itemName?: string;
  name?: string;
  item_desc?: string;
  print_desc?: string;
  printDesc?: string;
  scheme?: string;
  scheme_code?: string;
  scheme_name?: string;
  qty?: number;
  quantity?: number;
  return_qty?: number;
  sale_qty?: number;
  rate?: number;
  price?: number;
  mrp?: number;
  disc?: number;
  discount?: number;
  discount_amount?: number;
  tax?: number;
  tax_percent?: number;
  gst_percent?: number;
  taxRate?: number;
  amount?: number;
  subtotal?: number;
  net_amount?: number;
  total_amount?: number;
  hsn_code?: string;
  branch_code?: string;
  fy_code?: string;
  [key: string]: any;
}

interface SaleReturnHistoryModalProps {
  show: boolean;
  onClose: () => void;
  initialSearchCode?: string;
  onAddReturn: (selectedItems: ReturnSearchItem[]) => void;
  branchCode?: string;
  fyCode?: string;
}

export default function SaleReturnHistoryModal({
  show,
  onClose,
  initialSearchCode = "",
  onAddReturn,
  branchCode = "",
  fyCode = "",
}: SaleReturnHistoryModalProps) {
  const { get } = useApi();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawItems, setRawItems] = useState<ReturnSearchItem[]>([]);
  const [filterText, setFilterText] = useState("");
  const [focusedIndex, setFocusedIndex] = useState(0);

  const lastFetchKeyRef = useRef<string>("");

  const effectiveBranchCode =
    branchCode || localStorage.getItem("branch_code") || "";
  const effectiveFyCode = fyCode || localStorage.getItem("fy_code") || "";

  const fetchSearchResults = useCallback(
    async (codeToSearch: string, force = false) => {
      const trimmed = codeToSearch.trim();
      if (!trimmed) {
        setRawItems([]);
        setFocusedIndex(0);
        lastFetchKeyRef.current = "";
        return;
      }

      if (trimmed.length < 4) {
        setError("Minimum 4 characters required to search return history.");
        setRawItems([]);
        setFocusedIndex(0);
        lastFetchKeyRef.current = "";
        return;
      }

      const fetchKey = `${effectiveBranchCode}_${effectiveFyCode}_${trimmed.toLowerCase()}`;
      if (!force && lastFetchKeyRef.current === fetchKey) {
        return;
      }
      lastFetchKeyRef.current = fetchKey;

      setLoading(true);
      setError(null);
      try {
        const response = await get<any>("pos/sale-return/history", {
          branch_code: effectiveBranchCode,
          fy_code: effectiveFyCode,
          item_code: trimmed,
        });

        if (response.error) {
          setError(response.error);
          setRawItems([]);
          setFocusedIndex(0);
        } else {
          const validated = validateSaleReturnHistoryResponse(response.data);
          let list: ReturnSearchItem[] = [];
          if (Array.isArray(response.data)) {
            list = response.data;
          } else if (validated.rows && validated.rows.length > 0) {
            list = validated.rows as ReturnSearchItem[];
          } else if (response.data && Array.isArray(response.data.data)) {
            list = response.data.data;
          }

          setRawItems(list);
          setFocusedIndex(0);
        }
      } catch (err: any) {
        console.error("Sale return search failed:", err);
        setError(err?.message || "Failed to search sale return history");
        setRawItems([]);
        setFocusedIndex(0);
      } finally {
        setLoading(false);
      }
    },
    [get, effectiveBranchCode, effectiveFyCode],
  );

  useEffect(() => {
    if (show) {
      setFilterText("");
      lastFetchKeyRef.current = "";
      if (initialSearchCode) {
        fetchSearchResults(initialSearchCode, true);
      } else {
        setRawItems([]);
        setFocusedIndex(0);
      }
    }
  }, [show, initialSearchCode, fetchSearchResults]);

  // Normalize item fields
  const normalizedItems = useMemo(() => {
    return rawItems.map((item, idx) => {
      const invoiceNo =
        item.invoice_no ||
        item.invoice ||
        item.bill_no ||
        item.inv_no ||
        `INV-${idx + 1}`;

      let invoiceDate = "";
      if (item.created_at) {
        const rawDate = item.created_at.split(" ")[0];
        if (rawDate && rawDate.includes("-")) {
          const parts = rawDate.split("-");
          if (parts.length === 3) {
            invoiceDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
          } else {
            invoiceDate = rawDate;
          }
        } else {
          invoiceDate = rawDate;
        }
      } else {
        invoiceDate = item.invoice_date || item.date || item.bill_date || "";
      }

      const itemCode =
        item.item_code || item.itemCode || item.code || initialSearchCode;
      const itemName =
        item.item_name ||
        item.itemName ||
        item.name ||
        item.item_desc ||
        itemCode;
      const printDesc = item.print_desc || item.printDesc || "";
      const scheme = item.scheme_code || item.scheme || item.scheme_name || "-";
      const qty = parseFloat(String(item.qty ?? item.quantity ?? 1)) || 1;
      const rate = parseFloat(String(item.rate ?? item.price ?? 0)) || 0;
      const disc = parseFloat(String(item.discount ?? item.disc ?? 0)) || 0;
      const tax = parseFloat(String(item.tax ?? item.tax_percent ?? 0)) || 0;
      const computedSubtotal = (rate - disc) * qty;
      const amount =
        parseFloat(String(item.subtotal ?? item.amount ?? computedSubtotal)) ||
        computedSubtotal;

      const rawCreatedAt =
        item.created_at ||
        item.invoice_date ||
        item.invoiceDate ||
        item.date ||
        item.bill_date ||
        "";

      return {
        ...item,
        originalIndex: idx,
        invoice_no: invoiceNo,
        invoiceNo: invoiceNo,
        created_at: rawCreatedAt,
        invoiceDate: invoiceDate || rawCreatedAt,
        itemCode,
        itemName,
        printDesc,
        scheme: scheme === null ? "-" : scheme,
        qty,
        rate,
        disc,
        tax,
        amount,
      };
    });
  }, [rawItems, initialSearchCode]);

  // Filter items by search bar text
  const filteredItems = useMemo(() => {
    if (!filterText.trim()) return normalizedItems;
    const term = filterText.toLowerCase().trim();
    return normalizedItems.filter(
      (item) =>
        item.invoiceNo.toLowerCase().includes(term) ||
        item.invoiceDate.toLowerCase().includes(term) ||
        item.itemCode.toLowerCase().includes(term) ||
        item.itemName.toLowerCase().includes(term) ||
        item.printDesc.toLowerCase().includes(term),
    );
  }, [normalizedItems, filterText]);

  // Reset focus index when filtered items change
  useEffect(() => {
    setFocusedIndex(0);
  }, [filteredItems.length]);

  // KPI Calculations
  const totalItemsCount = filteredItems.length;
  const validReturnsCount = filteredItems.filter((i) => i.qty > 0).length;
  const totalValue = useMemo(() => {
    return filteredItems.reduce((acc, item) => acc + item.amount, 0);
  }, [filteredItems]);

  const returnableValue = totalValue;

  const handleSelectFocusedItem = useCallback(
    (indexToSelect?: number) => {
      const idx = indexToSelect !== undefined ? indexToSelect : focusedIndex;
      const targetItem = filteredItems[idx];
      if (targetItem) {
        onAddReturn([targetItem]);
        onClose();
      }
    },
    [filteredItems, focusedIndex, onAddReturn, onClose],
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (filteredItems.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIndex((prev) => Math.min(filteredItems.length - 1, prev + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleSelectFocusedItem();
    }
  };

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 p-4 animate-fade-in font-sans"
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-100">
        {/* MODAL HEADER */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
          <h3 className="text-xl font-bold text-slate-900 tracking-tight">
            Sale Return History
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-2 rounded-xl transition-all"
            type="button"
          >
            <X size={20} />
          </button>
        </div>

        {/* SEARCH INPUT BAR */}
        <div className="px-6 pt-5 pb-2 flex flex-col gap-1.5 bg-white">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Search by item name, code, invoice no or date..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-indigo-400/80 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm"
              autoFocus
            />
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1 font-medium pl-1">
            <span>
              💡 Navigation: Press ↑ ↓ to highlight items, press <strong>Enter</strong> or click to add item to return cart.
            </span>
          </div>
        </div>

        {/* SUMMARY KPI STAT CARDS */}
        <div className="px-6 py-3 grid grid-cols-4 gap-4 bg-white">
          <div className="bg-blue-50/60 border border-blue-100/80 rounded-2xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider">
                TOTAL ITEMS
              </div>
              <div className="text-2xl font-black text-blue-950 mt-0.5">
                {totalItemsCount}
              </div>
            </div>
            <div className="p-2.5 bg-blue-100/70 text-blue-600 rounded-xl">
              <Package size={20} />
            </div>
          </div>

          <div className="bg-emerald-50/60 border border-emerald-100/80 rounded-2xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
                VALID RETURNS
              </div>
              <div className="text-2xl font-black text-emerald-950 mt-0.5">
                {validReturnsCount}
              </div>
            </div>
            <div className="p-2.5 bg-emerald-100/70 text-emerald-600 rounded-xl">
              <CheckCircle2 size={20} />
            </div>
          </div>

          <div className="bg-purple-50/60 border border-purple-100/80 rounded-2xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-purple-600 uppercase tracking-wider">
                TOTAL VALUE
              </div>
              <div className="text-2xl font-black text-purple-950 mt-0.5">
                ₹{totalValue.toFixed(2)}
              </div>
            </div>
            <div className="p-2.5 bg-purple-100/70 text-purple-600 rounded-xl">
              <IndianRupee size={20} />
            </div>
          </div>

          <div className="bg-orange-50/60 border border-orange-100/80 rounded-2xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-orange-600 uppercase tracking-wider">
                RETURNABLE VALUE
              </div>
              <div className="text-2xl font-black text-orange-950 mt-0.5">
                ₹{returnableValue.toFixed(2)}
              </div>
            </div>
            <div className="p-2.5 bg-orange-100/70 text-orange-600 rounded-xl">
              <CreditCard size={20} />
            </div>
          </div>
        </div>

        {/* DATA TABLE */}
        <div className="px-6 py-2 flex-1 overflow-y-auto min-h-[220px] bg-white">
          {/* Header */}
          <div className="grid grid-cols-12 gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100 sticky top-0 z-10">
            <div className="col-span-1 text-center">#</div>
            <div className="col-span-2">INVOICE NO</div>
            <div className="col-span-2">DATE & ITEM</div>
            <div className="col-span-1 text-center">SCHEME</div>
            <div className="col-span-1 text-center">QTY</div>
            <div className="col-span-1 text-right">RATE</div>
            <div className="col-span-1 text-center">DISC</div>
            <div className="col-span-1 text-center">TAX</div>
            <div className="col-span-2 text-right">AMOUNT</div>
          </div>

          {loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
              <div className="text-sm font-semibold text-slate-600">
                Searching return history from server...
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="p-8 text-center text-rose-500 font-semibold text-sm">
              {error}
            </div>
          )}

          {!loading && !error && filteredItems.length === 0 && (
            <div className="p-12 text-center text-slate-400 font-medium text-sm flex flex-col items-center gap-2">
              <Package size={40} className="opacity-40" />
              <div>No return history found for this item.</div>
            </div>
          )}

          {!loading &&
            !error &&
            filteredItems.map((item, idx) => {
              const isFocused = focusedIndex === idx;

              return (
                <div
                  key={idx}
                  onClick={() => handleSelectFocusedItem(idx)}
                  className={`grid grid-cols-12 gap-2 text-xs px-4 py-3 rounded-xl border items-center cursor-pointer transition-all my-1.5 ${
                    isFocused
                      ? "bg-[#94C2FC] border-blue-500 text-slate-900 font-bold shadow-md scale-[1.002]"
                      : "bg-white border-slate-100 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  {/* # Index */}
                  <div className="col-span-1 text-center font-bold text-indigo-700">
                    {idx + 1}
                  </div>

                  {/* INVOICE NO */}
                  <div className="col-span-2 flex flex-col min-w-0">
                    <div className="font-bold truncate text-slate-900" title={item.invoiceNo}>
                      {item.invoiceNo}
                    </div>
                  </div>

                  {/* DATE & ITEM */}
                  <div className="col-span-2 flex flex-col min-w-0">
                    <div className="font-bold text-slate-800 truncate" title={item.itemCode}>
                      {item.itemCode}
                    </div>
                    <div
                      className="text-[10px] text-slate-600 font-medium truncate"
                      title={`${item.itemName} | Date: ${item.invoiceDate}`}
                    >
                      {item.invoiceDate ? `${item.invoiceDate} • ${item.itemName}` : item.itemName}
                    </div>
                  </div>

                  {/* SCHEME */}
                  <div className="col-span-1 flex justify-center">
                    <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 font-bold flex items-center justify-center text-[10px]">
                      {item.scheme === "-" ? "-" : item.scheme}
                    </span>
                  </div>

                  {/* QTY */}
                  <div className="col-span-1 flex justify-center">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-100/80 text-indigo-800 font-bold text-xs">
                      {item.qty}
                    </span>
                  </div>

                  {/* RATE */}
                  <div className="col-span-1 text-right font-medium">
                    ₹{item.rate.toFixed(2)}
                  </div>

                  {/* DISC */}
                  <div className="col-span-1 text-center text-slate-400">
                    {item.disc > 0 ? `₹${item.disc.toFixed(2)}` : "-"}
                  </div>

                  {/* TAX */}
                  <div className="col-span-1 text-center font-medium">
                    {item.tax > 0 ? `${item.tax}%` : "-"}
                  </div>

                  {/* AMOUNT */}
                  <div className="col-span-2 text-right font-bold text-rose-600 text-sm">
                    ₹{item.amount.toFixed(2)}
                  </div>
                </div>
              );
            })}
        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between">
          {/* FOCUSED ITEM SUMMARY CARD */}
          <div className="bg-white border border-slate-200/80 rounded-2xl px-5 py-2 flex flex-col justify-center shadow-sm">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              HIGHLIGHTED ITEM VALUE
            </div>
            <div className="text-xl font-black text-indigo-600">
              ₹ {(filteredItems[focusedIndex]?.amount || 0).toFixed(2)}
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xs transition shadow-sm"
              type="button"
            >
              Cancel
            </button>
            <button
              onClick={() => handleSelectFocusedItem()}
              disabled={filteredItems.length === 0}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-md shadow-indigo-600/30 active:scale-[0.98] transition"
              type="button"
            >
              <Check size={16} />
              <span>Add Return (Enter)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
