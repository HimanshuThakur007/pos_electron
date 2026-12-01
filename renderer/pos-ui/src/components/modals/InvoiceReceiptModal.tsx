import { X, Receipt, Loader2, Tag, ShieldCheck, Printer } from "lucide-react";

interface InvoiceReceiptModalProps {
  show: boolean;
  onClose: () => void;
  invoiceData: any | null;
  items: any[];
  payments: any[];
  isLoading: boolean;
  onReprint?: () => void;
}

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

export default function InvoiceReceiptModal({
  show,
  onClose,
  invoiceData,
  items,
  payments,
  isLoading,
  onReprint,
}: InvoiceReceiptModalProps) {
  if (!show || !invoiceData) return null;

  const header = invoiceData.header || invoiceData;
  const itemList = items && items.length > 0 ? items : invoiceData.items || [];
  const paymentList = payments && payments.length > 0 ? payments : invoiceData.payments || [];

  const isSaleReturn =
    header.doc_type === "3" ||
    header.doc_type === 3 ||
    (header.invoice_no && String(header.invoice_no).startsWith("R")) ||
    header.mod === "Return";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* MODAL HEADER BAR (No Print Button as requested) */}
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-blue-600 rounded-lg text-white">
              <Receipt size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white leading-none">
                  {isSaleReturn ? "Credit Note Details" : "Sales Invoice Details"}
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-500/30 text-blue-200 border border-blue-400/30">
                  {isSaleReturn ? "Credit Note" : header.doc_type === "2" ? "B2B Invoice" : "Retail Sale"}
                </span>
                {header.mod && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    {header.mod}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                Inv: {header.invoice_no || "—"} | ERP: {header.erp_invoice_no || "—"} {header.erp_order_no ? `| ERP Order: ${header.erp_order_no}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onReprint && (
              <button
                onClick={onReprint}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                title={isSaleReturn ? "Reprint Credit Note Receipt" : "Reprint Tax Invoice Receipt"}
              >
                <Printer size={15} />
                <span>Reprint</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* MODAL CONTENT CONTAINER (Ultra-Compact to Avoid Scroll) */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {/* COMPACT METADATA GRID */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-[11px]">
            <div>
              <span className="text-[9.5px] font-bold uppercase text-slate-400 block">
                Saved Date & Time
              </span>
              <span className="font-semibold text-slate-800">
                {formatDateTimeIST(header.pos_bill_saved_at || header.created_at)}
              </span>
            </div>

            <div>
              <span className="text-[9.5px] font-bold uppercase text-slate-400 block">
                Branch & Terminal
              </span>
              <span className="font-bold text-slate-800">
                {header.branch_code || "—"} (Term: {header.terminal_code || "A"})
              </span>
            </div>

            <div>
              <span className="text-[9.5px] font-bold uppercase text-slate-400 block">
                Cashier & User ID
              </span>
              <span className="font-semibold text-slate-800">
                {header.cashier_name || "Cashier"} {header.user_id ? `(ID: ${header.user_id})` : ""}
              </span>
            </div>

            <div>
              <span className="text-[9.5px] font-bold uppercase text-slate-400 block">
                Tax Region & FY
              </span>
              <span className="font-semibold text-slate-800">
                {header.tax_region || "SGST/CGST"} ({header.fin_year || "2026-27"})
              </span>
            </div>
          </div>

          {/* COMPACT LINE ITEMS TABLE */}
          <div className="space-y-1">
            <div className="flex items-center justify-between px-1">
              <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider flex items-center gap-1">
                Line Items ({itemList.length})
              </h4>
              {header.sku_count && (
                <span className="text-[10px] text-slate-500 font-medium">
                  {header.sku_count} SKU(s) | Total Qty: <strong className="text-slate-800">{header.total_qty || 0}</strong>
                </span>
              )}
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs max-h-56 overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-100 text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                  <tr>
                    <th className="py-1.5 px-2 border-b border-slate-200 w-6 text-center">#</th>
                    <th className="py-1.5 px-2 border-b border-slate-200">Item Code & Description</th>
                    <th className="py-1.5 px-2 border-b border-slate-200 text-right">MRP</th>
                    <th className="py-1.5 px-2 border-b border-slate-200 text-center">Qty</th>
                    <th className="py-1.5 px-2 border-b border-slate-200 text-right">Rate</th>
                    <th className="py-1.5 px-2 border-b border-slate-200 text-center">Tax %</th>
                    <th className="py-1.5 px-2 border-b border-slate-200 text-right">Taxable</th>
                    <th className="py-1.5 px-2 border-b border-slate-200 text-right">CGST</th>
                    <th className="py-1.5 px-2 border-b border-slate-200 text-right">SGST</th>
                    <th className="py-1.5 px-2 border-b border-slate-200 text-right">Discount</th>
                    <th className="py-1.5 px-2 border-b border-slate-200 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="text-[11px] divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan={11} className="py-10 text-center text-slate-500">
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 size={16} className="animate-spin text-blue-600" />
                          Loading invoice items...
                        </div>
                      </td>
                    </tr>
                  ) : itemList.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-8 text-center text-slate-400 font-medium">
                        No item details returned for this invoice.
                      </td>
                    </tr>
                  ) : (
                    itemList.map((item: any, idx: number) => {
                      const qty = Number(item.qty || item.total_qty || 1);
                      const mrp = Number(item.mrp || 0);
                      const rate = Number(item.rate || mrp);
                      const discount = Number(item.discount || 0);
                      const taxable = Number(item.taxable_amount || rate * qty - discount);
                      const cgst = Number(item.cgst_amount || 0);
                      const sgst = Number(item.sgst_amount || 0);
                      const subtotal = Number(item.subtotal || item.total_amount || taxable);

                      return (
                        <tr key={idx} className="hover:bg-slate-50/80">
                          <td className="py-1.5 px-2 text-center text-slate-400 font-medium">{idx + 1}</td>
                          <td className="py-1.5 px-2 font-medium text-slate-800">
                            <div className="font-bold text-slate-900">{item.item_name || item.print_desc || "Item"}</div>
                            <div className="text-[9.5px] font-mono text-slate-400">
                              Code: {item.item_code} {item.scheme_code ? `| Scheme: ${item.scheme_code}` : ""}
                            </div>
                          </td>
                          <td className="py-1.5 px-2 text-right text-slate-600">{formatCurrency(mrp)}</td>
                          <td className="py-1.5 px-2 text-center font-bold text-slate-900">{qty}</td>
                          <td className="py-1.5 px-2 text-right text-slate-700">{formatCurrency(rate)}</td>
                          <td className="py-1.5 px-2 text-center text-slate-600 font-mono text-[10px]">
                            {item.tax_percent ? `${item.tax_percent}%` : "5%"}
                          </td>
                          <td className="py-1.5 px-2 text-right text-slate-700">{formatCurrency(taxable)}</td>
                          <td className="py-1.5 px-2 text-right text-slate-600">{formatCurrency(cgst)}</td>
                          <td className="py-1.5 px-2 text-right text-slate-600">{formatCurrency(sgst)}</td>
                          <td className="py-1.5 px-2 text-right text-amber-700 font-semibold">{formatCurrency(discount)}</td>
                          <td className="py-1.5 px-2 text-right font-bold text-slate-900">{formatCurrency(subtotal)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* COMPACT FOOTER SUMMARY GRID */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
            {/* Payments List */}
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 space-y-1">
              <h5 className="font-bold text-slate-800 text-[10px] uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck size={12} className="text-emerald-600" /> Payments ({paymentList.length})
              </h5>
              {paymentList.length === 0 ? (
                <div className="text-[11px] text-slate-500">
                  Mode: <span className="font-bold uppercase text-slate-800">{header.tender_mode || "Cash"}</span> ({formatCurrency(header.total_amount)})
                </div>
              ) : (
                paymentList.map((pay: any, pIdx: number) => (
                  <div key={pIdx} className="flex justify-between items-center text-[11px] text-slate-700 bg-white px-2 py-1 rounded border border-slate-100">
                    <span className="font-bold uppercase text-slate-800">{pay.mode || "Cash"}</span>
                    <span className="font-bold text-emerald-700">{formatCurrency(pay.amount)}</span>
                  </div>
                ))
              )}
            </div>

            {/* Tax Breakdown */}
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 space-y-1">
              <h5 className="font-bold text-slate-800 text-[10px] uppercase tracking-wider flex items-center gap-1">
                <Tag size={12} className="text-blue-600" /> Tax Breakdown
              </h5>
              <div className="flex justify-between text-[11px] text-slate-600">
                <span>CGST:</span>
                <span className="font-semibold text-slate-800">{formatCurrency(header.total_cgst)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-600">
                <span>SGST:</span>
                <span className="font-semibold text-slate-800">{formatCurrency(header.total_sgst)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-600 border-t border-slate-200/60 pt-0.5">
                <span>Total Tax Amount:</span>
                <span className="font-bold text-slate-900">{formatCurrency(header.tax_amount || header.total_tax)}</span>
              </div>
            </div>

            {/* Totals Summary */}
            <div className="bg-slate-900 text-white p-2.5 rounded-xl border border-slate-800 space-y-1">
              <div className="flex justify-between text-[11px] text-slate-300">
                <span>Taxable Amount:</span>
                <span className="font-medium text-slate-200">{formatCurrency(header.taxable_amount)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-amber-400">
                <span>Total Discount:</span>
                <span className="font-medium">-{formatCurrency(header.total_discount)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-300">
                <span>Round Off:</span>
                <span className="font-mono text-slate-300">{header.round_off || "0.00"}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-white border-t border-slate-700/80 pt-1">
                <span>Grand Total:</span>
                <span className="text-emerald-400">{formatCurrency(header.total_amount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
