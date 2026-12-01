import { useMemo, useState } from "react";
import {
  ReceiptIndianRupee,
  CreditCard,
  Wallet,
  Layers,
  Save,
  QrCode,
  Ticket,
} from "lucide-react";
// import { useNavigate } from "react-router-dom";

import CustomerSearchCardClassic from "./CustomerSearchCardClassic";

const modeStyles = {
  cash: {
    active: "bg-emerald-50 border-emerald-500 text-emerald-800",
    iconClass: "text-emerald-600",
    iconBg: "bg-emerald-100",
  },
  card: {
    active: "bg-blue-50 border-blue-500 text-blue-800",
    iconClass: "text-blue-600",
    iconBg: "bg-blue-100",
  },
  upi: {
    active: "bg-purple-50 border-purple-500 text-purple-800",
    iconClass: "text-purple-600",
    iconBg: "bg-purple-100",
  },
  split: {
    active: "bg-amber-50 border-amber-500 text-amber-800",
    iconClass: "text-amber-600",
    iconBg: "bg-amber-100",
  },
};

function GSTCustomerCard({
  gstNumber,
  branchGstin,
  b2bCustomer,
  onChangeGST,
}: {
  gstNumber: string;
  branchGstin: string;
  b2bCustomer?: any;
  onChangeGST?: () => void;
}) {
  const stateCode = gstNumber?.substring(0, 2);
  const branchStateCode = branchGstin?.substring(0, 2);
  const taxType =
    stateCode && branchStateCode && stateCode === branchStateCode
      ? "CGST + SGST"
      : "IGST";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
      <div className="px-3 py-2 border-b border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
        <h5 className="text-sm font-semibold text-slate-800">B2B Customer</h5>
        <button
          onClick={onChangeGST}
          className="text-[10px] text-indigo-600 font-semibold border border-indigo-200 bg-indigo-50 px-2 py-0.5 rounded hover:bg-indigo-100 transition"
        >
          Change
        </button>
      </div>
      <div className="p-3 text-xs space-y-1.5 text-slate-700">
        {b2bCustomer ? (
          <>
            <div className="flex justify-between items-start gap-2">
              <span className="font-bold text-sm text-slate-900 truncate">
                {b2bCustomer.company_name || gstNumber}
              </span>
              {taxType && (
                <span
                  className={`font-bold shrink-0 ${taxType === "IGST" ? "text-amber-600" : "text-emerald-600"}`}
                >
                  {taxType}
                </span>
              )}
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-slate-500">
                GSTIN:{" "}
                <span className="text-slate-800 font-semibold">
                  {gstNumber}
                </span>
              </span>
              <span className="text-slate-500">
                State:{" "}
                <span className="text-slate-800 font-semibold">
                  {b2bCustomer.state || "—"}
                </span>
              </span>
            </div>
            {b2bCustomer.selected_address && (
              <div className="text-[11px] text-slate-600 leading-tight mt-1 border-t border-slate-100 pt-1.5">
                {b2bCustomer.selected_address.addr1}
                {b2bCustomer.selected_address.addr2
                  ? `, ${b2bCustomer.selected_address.addr2}`
                  : ""}
                {b2bCustomer.selected_address.street
                  ? `, ${b2bCustomer.selected_address.street}`
                  : ""}
                <br />
                {b2bCustomer.selected_address.district} ·{" "}
                {b2bCustomer.selected_address.pincode}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="font-bold text-sm text-slate-900 truncate">
              {gstNumber}
            </div>
            <div className="text-[11px] text-slate-400">
              Fetching GST details...
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface ClassicRightPanelProps {
  isSaleReturn?: boolean;
  summary?: any;
  cartItems?: any[];
  totalQty?: number | string;
  tenderMode?: string;
  setTenderMode?: (mode: string) => void;
  onPayNow?: () => void;
  onHoldBill?: () => void;
  onOpenSplitPayment?: () => void;
  onOpenPaymentModal?: (mode: string) => void;
  customerKeyword?: string;
  setCustomerKeyword?: (keyword: string) => void;
  customerResults?: any[];
  customerLoading?: boolean;
  customerSearched?: boolean;
  selectedCustomer?: any;
  setSelectedCustomer?: (customer: any) => void;
  searchCustomers?: () => void;
  onAddNewCustomer?: () => void;
  // onEditSelectedCustomer?: () => void;
  onEditSelectedCustomer?: (data: any) => void;
  onRemoveCustomer?: () => void;
  setManualMode?: (mode: string) => void;
  netOffline?: boolean;
  manualMode?: string;
  roundOff?: number;
  isB2B?: boolean;
  branchInfo?: { address: string; gstin: string; phoneNo: string };
  onChangeGST?: () => void;
  appliedCoupon?: any;
  onApplyCoupon?: (code: string) => void;
  onRemoveCoupon?: () => void;
}

function money(n: number | string | undefined) {
  const v = Number(n || 0);
  return `₹${v.toFixed(2)}`;
}

export default function ClassicRightPanel({
  isSaleReturn,
  summary,
  cartItems,
  totalQty,
  // roundOff,
  tenderMode,
  setTenderMode,
  onPayNow,
  // onHoldBill,
  // onOpenSplitPayment,
  onOpenPaymentModal,

  customerKeyword,
  setCustomerKeyword,
  customerResults,
  customerLoading,
  customerSearched,
  selectedCustomer,
  setSelectedCustomer,
  searchCustomers,
  onAddNewCustomer,
  onEditSelectedCustomer,
  // onRemoveCustomer,
  netOffline,
  // manualMode,
  // setManualMode,
  isB2B,
  branchInfo,
  roundOff,
  onChangeGST,
  appliedCoupon,
  onApplyCoupon,
  onRemoveCoupon,
}: ClassicRightPanelProps) {
  const [couponInput, setCouponInput] = useState("");
  const finalRoundOff = Number(summary?.roundOff ?? roundOff ?? 0);
  // const navigate = useNavigate();

  const isMac = useMemo(
    () => navigator.userAgent.toUpperCase().indexOf("MAC") >= 0,
    [],
  );

  const total = Number(summary?.total ?? summary?.grandTotal ?? 0);
  const subTotal = Number(summary?.subtotal ?? summary?.subTotal ?? 0);
  const discount = Number(summary?.discount ?? 0);
  const tax = Number(summary?.tax ?? summary?.taxAmount ?? 0);
  const qty = Number(totalQty ?? summary?.qty ?? 0);
  const itemCount = Array.isArray(cartItems) ? cartItems.length : 0;
  // console.log("unroundedFinalTotal", unroundedFinalTotal);
  const isIGST = useMemo(() => {
    if (!isB2B || !branchInfo?.gstin || !selectedCustomer?.gstin) return false;
    return (
      branchInfo.gstin.substring(0, 2) !==
      selectedCustomer.gstin.substring(0, 2)
    );
  }, [isB2B, branchInfo, selectedCustomer]);

  // console.log("total", total);

  const exactCGST = isIGST ? 0 : tax / 2;
  const exactSGST = isIGST ? 0 : tax / 2;
  const roundedCGST =
    summary?.totalCGST !== undefined
      ? summary.totalCGST
      : parseFloat(exactCGST.toFixed(2));
  const roundedSGST =
    summary?.totalSGST !== undefined
      ? summary.totalSGST
      : parseFloat(exactSGST.toFixed(2));
  const taxRoundingDifference = tax - (roundedCGST + roundedSGST);
  /* ============================
       NETWORK MODE
    ============================ */

  // const isOnline = netOffline ? false : manualMode === "online";
  //   const isOnline = true;

  /* ============================
       PAYMENT HANDLER
    ============================ */

  const handleTenderClick = (mode: any) => {
    setTenderMode?.(mode);
    onOpenPaymentModal?.(mode);
  };
  return (
    <div className="col-span-3 h-full min-h-0">
      <div className="h-full min-h-0 flex flex-col gap-3">
        {/* ===================================
                    BILL SUMMARY
            =================================== */}

        <div className="rounded-2xl border border-slate-100 bg-white shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
          <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                <ReceiptIndianRupee className="w-4 h-4" />
              </div>
              <h6 className="text-sm font-bold text-slate-800 tracking-tight">
                Bill Summary
              </h6>
            </div>
            <span className="text-[10px] font-semibold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">
              {isSaleReturn ? "Sale Return" : "Sale"}
            </span>
          </div>

          <div className="p-4 space-y-3.5">
            {/* Quick Stats Grid */}
            <div className="grid grid-cols-4 gap-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-2 text-center transition-all hover:bg-slate-50">
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                  Items
                </div>
                <div className="text-sm font-extrabold text-slate-700 mt-0.5">
                  {itemCount}
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-2 text-center transition-all hover:bg-slate-50">
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                  Qty
                </div>
                <div className="text-sm font-extrabold text-slate-700 mt-0.5">
                  {qty}
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-2 text-center transition-all hover:bg-slate-50">
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                  Gross
                </div>
                <div
                  className="text-xs font-extrabold text-slate-700 mt-0.5 truncate"
                  title={money(subTotal)}
                >
                  {money(subTotal)}
                </div>
              </div>

              <div
                className={`rounded-xl border p-2 text-center transition-all ${
                  discount > 0
                    ? "border-emerald-100 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-700"
                    : "border-slate-100 bg-slate-50/50 hover:bg-slate-50 text-slate-500"
                }`}
              >
                <div
                  className={`text-[10px] font-medium uppercase tracking-wider ${discount > 0 ? "text-emerald-500" : "text-slate-500"}`}
                >
                  Saved
                </div>
                <div
                  className="text-xs font-extrabold mt-0.5 truncate"
                  title={money(discount)}
                >
                  {discount > 0 ? `-${money(discount)}` : "₹0.00"}
                </div>
              </div>
            </div>

            {/* Breakdown List */}
            <div className="space-y-2 text-[13px] border-t border-slate-100/70 pt-3">
              <div className="flex justify-between items-center text-slate-500">
                <span className="font-medium">Subtotal (before tax)</span>
                <span className="font-semibold text-slate-700">
                  {money(
                    Number(summary?.taxableValue ?? subTotal - discount - tax),
                  )}
                </span>
              </div>

              <div className="flex justify-between items-center text-slate-500">
                <span className="font-medium">Total Tax (GST)</span>
                <span className="font-semibold text-slate-700 font-bold">
                  {money(tax)}
                </span>
              </div>

              {!isIGST && (
                <>
                  <div className="flex justify-between items-center text-slate-500 pl-2 border-l-2 border-slate-100">
                    <span className="flex items-center gap-1.5 font-medium text-slate-400 text-xs">
                      <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                      CGST
                    </span>
                    <span className="font-semibold text-slate-600 text-xs">
                      {money(roundedCGST)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500 pl-2 border-l-2 border-slate-100">
                    <span className="flex items-center gap-1.5 font-medium text-slate-400 text-xs">
                      <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                      SGST
                    </span>
                    <span className="font-semibold text-slate-600 text-xs">
                      {money(roundedSGST)}
                    </span>
                  </div>
                </>
              )}

              {isIGST && (
                <div className="flex justify-between items-center text-slate-500 pl-2 border-l-2 border-slate-100">
                  <span className="flex items-center gap-1.5 font-medium text-slate-400 text-xs">
                    <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                    IGST
                  </span>
                  <span className="font-semibold text-slate-600 text-xs">
                    {money(tax)}
                  </span>
                </div>
              )}

              {(finalRoundOff !== 0 || taxRoundingDifference !== 0) && (
                <div className="flex justify-between items-center text-slate-500">
                  <span className="font-medium">Round Off</span>
                  <span
                    className={`font-semibold ${
                      finalRoundOff + taxRoundingDifference < 0
                        ? "text-rose-600"
                        : "text-slate-600"
                    }`}
                  >
                    {money(finalRoundOff + taxRoundingDifference)}
                  </span>
                </div>
              )}
            </div>

            {/* Premium Grand Total */}
            <div className="relative group overflow-hidden rounded-xl bg-slate-900 bg-gradient-to-r from-slate-900 to-indigo-950 text-white px-4 py-3 flex items-center justify-between shadow-md shadow-indigo-950/20 hover:shadow-lg transition-all duration-300">
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full blur-xl translate-x-8 -translate-y-8 group-hover:scale-125 transition-transform duration-500"></div>

              <div className="space-y-0.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                  Net Payable
                </span>
                <div className="text-[10px] text-slate-400">
                  Inclusive of all taxes
                </div>
              </div>

              <div className="text-2xl font-black tracking-tight text-white drop-shadow-sm">
                {money(total)}
              </div>
            </div>
          </div>
        </div>

        {/* =================================
                    PAYMENT (Hidden for Sale Return)
            =============================== */}
        {!isSaleReturn && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="p-3">
              {/* PAYMENT MODES */}
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: "cash", label: "Cash", icon: Wallet },
                  { id: "card", label: "Card", icon: CreditCard },
                  { id: "upi", label: "UPI", icon: QrCode },
                  { id: "split", label: "Split", icon: Layers },
                ].map((mode) => {
                  const Icon = mode.icon;
                  const isSelected = tenderMode === mode.id;
                  const style = modeStyles[mode.id as keyof typeof modeStyles];
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => handleTenderClick(mode.id)}
                      className={`group rounded-xl border-2 p-1.5 text-xs font-bold transition-all duration-200 flex flex-col items-center justify-center gap-1 h-14
                      ${
                        isSelected
                          ? `${style.active} ring-1 ring-offset-0 ring-current`
                          : "bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:text-slate-700"
                      }`}
                    >
                      <div
                        className={`p-1 rounded-full transition-colors ${
                          isSelected
                            ? "bg-white"
                            : "bg-slate-100 group-hover:bg-slate-200"
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 transition-colors ${
                            isSelected ? style.iconClass : "text-slate-400"
                          }`}
                        />
                      </div>
                      <span className="transition-colors leading-none">
                        {mode.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* =========================
                    CUSTOMER SEARCH
                ========================== */}

        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-1 flex flex-col gap-3">
          {!isSaleReturn && (!netOffline && isB2B ? (
            <GSTCustomerCard
              gstNumber={customerKeyword || ""}
              branchGstin={branchInfo?.gstin || ""}
              b2bCustomer={selectedCustomer}
              onChangeGST={onChangeGST}
            />
          ) : !netOffline ? (
            <CustomerSearchCardClassic
              customerKeyword={customerKeyword}
              setCustomerKeyword={setCustomerKeyword}
              customerResults={customerResults}
              customerLoading={customerLoading}
              customerSearched={customerSearched}
              selectedCustomer={selectedCustomer}
              setSelectedCustomer={setSelectedCustomer}
              searchCustomers={searchCustomers}
              onAddNew={onAddNewCustomer}
              onEditSelected={onEditSelectedCustomer}
            />
          ) : null)}

          {/* =========================
                      REDEEM COUPON (Hidden for Sale Return)
              ========================== */}
          {/* =========================
                      REDEEM COUPON (Hidden for Sale Return)
              ========================== */}
          {!isSaleReturn && (
            <div className="rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50/50 via-white to-purple-50/30 shadow-xs overflow-hidden shrink-0 p-2">
              {appliedCoupon ? (
                <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                  <div className="flex items-center gap-2">
                    <Ticket className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <div className="flex flex-col leading-tight">
                      <span className="text-xs font-bold text-emerald-800">
                        {appliedCoupon.code || "APPLIED"}
                      </span>
                      <span className="text-[9px] font-semibold text-emerald-600">
                        Coupon Applied
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={onRemoveCoupon}
                    className="text-[10px] font-bold text-rose-600 hover:text-rose-700 uppercase tracking-wider px-2 py-0.5 bg-white border border-rose-200 rounded shadow-2xs transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1 pl-1 text-indigo-600 shrink-0">
                    <Ticket className="w-3.5 h-3.5" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 hidden sm:inline">
                      Coupon:
                    </span>
                  </div>
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) =>
                      setCouponInput(e.target.value.toUpperCase())
                    }
                    placeholder="ENTER COUPON CODE"
                    className="flex-1 h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-1 focus:ring-indigo-500 uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (onApplyCoupon) onApplyCoupon(couponInput);
                      setCouponInput("");
                    }}
                    disabled={!couponInput.trim()}
                    className="h-8 px-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 text-white text-[11px] font-bold rounded-lg transition-colors shrink-0 shadow-2xs"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Save Bill / Sale Return Button */}
        <button
          type="button"
          onClick={onPayNow}
          className={`w-full py-3 rounded-xl text-white font-bold text-base active:scale-[0.99] transition flex items-center justify-between gap-2 shadow-lg px-4 ${
            isSaleReturn
              ? "bg-purple-600 hover:bg-purple-700 shadow-purple-600/30"
              : "bg-green-600 hover:bg-green-700 shadow-green-600/30"
          }`}
        >
          <div className="flex items-center gap-2">
            <Save size={16} />
            <span>{isSaleReturn ? "Save Sale Return" : "Save & Print Bill"}</span>
          </div>
          <kbd
            className={`px-2 py-1 text-xs font-bold rounded-md border ${
              isSaleReturn
                ? "text-purple-100 bg-purple-700/50 border-purple-500/50"
                : "text-green-100 bg-green-700/50 border-green-500/50"
            }`}
          >
            {isMac ? "⌥" : "Alt"} P
          </kbd>
        </button>
      </div>
    </div>
  );
}
