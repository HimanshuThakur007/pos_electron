import {
  MdStore,
  MdStars,
  MdLocalOffer,
  MdCheckCircle,
  MdReceipt,
  MdDiscount,
  MdVerified,
  MdOutlineQrCode2,
} from "react-icons/md";

interface CustomerFacingDisplayProps {
  cart: any[];
  totals: {
    totalQty: number;
    grandTotal: number;
    totalDiscount: number;
    taxableValue: number;
    totalTax: number;
  };
  customer?: any;
  theme: "light" | "dark";
  schemes?: any[];
}

export default function CustomerFacingDisplay({
  cart,
  totals,
  customer,
  theme,
  // schemes = [],
}: CustomerFacingDisplayProps) {
  const isDark = theme === "dark";
  const bgRoot = isDark ? "bg-slate-950" : "bg-slate-100";
  const receiptBg = isDark
    ? "bg-slate-900 text-slate-100"
    : "bg-white text-slate-900";
  const receiptBorder = isDark ? "border-slate-800" : "border-slate-200";
  const textMuted = isDark ? "text-slate-400" : "text-slate-500";
  const promoBg = isDark
    ? "bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900"
    : "bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900";

  // Helper to extract scheme label from item
  const getItemSchemeLabel = (item: any) => {
    if (item.schemeName) return item.schemeName;
    if (item.scheme) return item.scheme;
    if (item.appliedScheme) return item.appliedScheme;
    if (item.schm_camp_grp) return item.schm_camp_grp;
    if (item.scheme_description) return item.scheme_description;
    if (item.discount > 0) return "Promotional Discount Scheme";
    return null;
  };

  return (
    <div
      className={`flex h-screen w-screen overflow-hidden font-sans select-none ${bgRoot}`}
    >
      {/* LEFT PANE: Industry Standard Billboard & Active Schemes Showcase (58%) */}
      <div
        className={`w-[58%] flex flex-col relative overflow-hidden text-white ${promoBg}`}
      >
        {/* Ambient Subtle Geometric Background Pattern */}
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:24px_24px]" />

        {/* TOP BRAND HEADER */}
        <div className="relative z-10 flex items-center justify-between px-10 py-6 bg-black/20 backdrop-blur-md border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center">
              <MdStore size={26} className="text-blue-300" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-wider uppercase text-white leading-none">
                Market 99
              </h1>
              <p className="text-xs font-semibold text-blue-200 uppercase tracking-widest mt-0.5">
                Official Customer Display System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 px-3 py-1.5 rounded-full text-emerald-300 text-xs font-bold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Live Checkout Active</span>
          </div>
        </div>

        {/* MAIN BODY CONTENT */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-10 text-center overflow-y-auto">
          {customer ? (
            /* WELCOME MEMBER STATE */
            <div className="animate-in fade-in slide-in-from-bottom-6 duration-500 max-w-xl">
              <div className="w-24 h-24 bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl rotate-2">
                <MdStars size={60} />
              </div>
              <span className="text-xs font-black uppercase tracking-[0.25em] text-amber-300 bg-amber-400/10 px-4 py-1.5 rounded-full border border-amber-400/30">
                VIP Club Member
              </span>
              <h1 className="text-5xl font-black mt-4 mb-3 drop-shadow-md">
                {customer.name}
              </h1>
              <p className="text-xl text-blue-100 font-medium">
                Welcome back! Member offers & discounts applied automatically.
              </p>
            </div>
          ) : cart.length === 0 ? (
            /* IDLE WELCOME SCREEN */
            <div className="animate-in fade-in zoom-in-95 duration-700 max-w-xl">
              <div className="w-28 h-28 bg-white/10 backdrop-blur-md rounded-3xl border border-white/20 flex items-center justify-center mx-auto mb-8 shadow-2xl">
                <MdStore size={68} className="text-blue-300" />
              </div>
              <h1 className="text-5xl font-black mb-4 leading-tight">
                Welcome to <br />
                <span className="text-blue-300">Market 99</span>
              </h1>
              <p className="text-xl text-blue-100 font-medium leading-relaxed">
                Scan your items to begin checkout. Enjoy special store-wide
                savings today!
              </p>
            </div>
          ) : (
            /* ACTIVE CHECKOUT & ACTIVE SCHEMES HIGHLIGHT */
            <div className="animate-in fade-in slide-in-from-bottom-6 duration-500 w-full max-w-2xl space-y-6 text-left">
              {/* Savings Celebration Banner */}
              {totals.totalDiscount > 0 && (
                <div className="bg-gradient-to-r from-emerald-500/20 to-teal-500/20 backdrop-blur-md border border-emerald-400/40 rounded-2xl p-5 flex items-center justify-between shadow-xl">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-lg">
                      <MdDiscount size={28} />
                    </div>
                    <div>
                      <h3 className="text-sm font-black uppercase tracking-wider text-emerald-300">
                        Scheme Savings Applied!
                      </h3>
                      <p className="text-xs text-emerald-100 font-medium">
                        You are saving on today's promotional items
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-emerald-200 uppercase tracking-wider block">
                      Total Saved
                    </span>
                    <span className="text-3xl font-black text-emerald-300">
                      ₹{totals.totalDiscount.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              {/* Active Schemes Showcase Card */}
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2 text-pink-300 font-black uppercase text-sm tracking-wider">
                    <MdLocalOffer size={20} />
                    <span>Store Promotional Schemes</span>
                  </div>
                  <span className="text-xs font-bold text-blue-200 bg-blue-500/20 px-2.5 py-0.5 rounded-full border border-blue-400/30">
                    Active Offers
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-black/20 rounded-xl p-3.5 border border-white/10">
                    <div className="flex items-center gap-2 text-amber-300 font-bold text-xs mb-1">
                      <MdStars size={16} />
                      <span>Volume Discount</span>
                    </div>
                    <p className="text-xs text-slate-200 font-medium">
                      Special tier pricing applied on multiple quantity items.
                    </p>
                  </div>

                  <div className="bg-black/20 rounded-xl p-3.5 border border-white/10">
                    <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs mb-1">
                      <MdVerified size={16} />
                      <span>Instant Scheme Saver</span>
                    </div>
                    <p className="text-xs text-slate-200 font-medium">
                      Automated promo calculations applied directly at checkout.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM FOOTER BAR */}
        <div className="relative z-10 w-full bg-black/30 backdrop-blur-md px-10 py-4 border-t border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-white/80 uppercase tracking-widest">
            <MdCheckCircle size={16} className="text-emerald-400" />
            <span>Thank you for shopping with us</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-200">
            <MdOutlineQrCode2 size={18} className="text-white" />
            <span>Ask cashier for Digital E-Receipt</span>
          </div>
        </div>
      </div>

      {/* RIGHT PANE: Industry Standard Checkout Tape & Items List (42%) */}
      <div
        className={`w-[42%] flex flex-col shadow-[0_0_50px_rgba(0,0,0,0.2)] z-20 ${receiptBg}`}
      >
        {/* Receipt Header */}
        <div
          className={`pt-8 pb-5 px-6 border-b-2 border-dashed ${receiptBorder} flex items-center justify-between shrink-0`}
        >
          <div>
            <h2 className="text-xl font-black uppercase tracking-[0.15em] text-slate-900 dark:text-white leading-none">
              Itemized Order
            </h2>
            <p
              className={`text-xs uppercase tracking-wider font-bold mt-1 ${textMuted}`}
            >
              Customer Checkout View
            </p>
          </div>
          <div className="bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-right">
            <span className="text-[10px] font-bold uppercase text-slate-400 block leading-none">
              Items
            </span>
            <span className="text-lg font-black text-blue-600 dark:text-blue-400 leading-none">
              {totals.totalQty} Qty
            </span>
          </div>
        </div>

        {/* Itemized List Feed */}
        <div className="flex-1 overflow-y-auto no-scrollbar">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center opacity-40 space-y-3">
              <MdReceipt size={64} className="text-slate-400" />
              <p className="text-lg font-bold uppercase tracking-widest text-slate-500">
                Cart is Empty
              </p>
              <p className="text-xs text-slate-400 max-w-xs">
                Items will appear here live as they are scanned by the cashier.
              </p>
            </div>
          ) : (
            <ul
              className={`divide-y ${isDark ? "divide-slate-800" : "divide-slate-100"}`}
            >
              {cart.map((item, index) => {
                const schemeText = getItemSchemeLabel(item);
                const isLatestScanned = index === cart.length - 1;
                const unitPrice = Number(item.price || 0);
                const discountPerUnit = Number(item.discount || 0);
                const netPrice = unitPrice - discountPerUnit;
                const lineTotal = netPrice * item.qty;

                return (
                  <li
                    key={item.id || index}
                    className={`px-6 py-4 transition-colors ${
                      isLatestScanned
                        ? isDark
                          ? "bg-blue-950/40 border-l-4 border-blue-500"
                          : "bg-blue-50/70 border-l-4 border-blue-600"
                        : ""
                    }`}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-lg font-bold leading-snug truncate">
                            {item.itemName || item.name || "Item"}
                          </h4>
                          {isLatestScanned && (
                            <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-blue-600 text-white shrink-0">
                              NEW
                            </span>
                          )}
                        </div>

                        {/* Quantity & Unit Price */}
                        <div
                          className={`text-sm font-semibold mt-0.5 flex items-center gap-2 ${textMuted}`}
                        >
                          <span>
                            {item.qty} × ₹{unitPrice.toFixed(2)}
                          </span>
                          {discountPerUnit > 0 && (
                            <span className="line-through text-slate-400 text-xs">
                              ₹{(unitPrice * item.qty).toFixed(2)}
                            </span>
                          )}
                        </div>

                        {/* APPLIED SCHEME BADGE */}
                        {schemeText && (
                          <div className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold">
                            <MdLocalOffer
                              size={13}
                              className="shrink-0 text-amber-600 dark:text-amber-400"
                            />
                            <span className="truncate max-w-[200px]">
                              Scheme: {schemeText}
                            </span>
                          </div>
                        )}

                        {/* Individual Item Savings */}
                        {discountPerUnit > 0 && (
                          <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                            <span>
                              Saved: -₹{(discountPerUnit * item.qty).toFixed(2)}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Final Line Item Price */}
                      <div className="text-2xl font-black text-right shrink-0 min-w-[90px]">
                        ₹{lineTotal.toFixed(2)}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* TOTALS SUMMARY BLOCK */}
        <div
          className={`p-6 border-t-2 border-solid ${receiptBorder} ${
            isDark ? "bg-slate-950/80" : "bg-slate-50"
          } shrink-0`}
        >
          <div className="space-y-2 mb-4 text-sm font-semibold">
            <div className={`flex justify-between ${textMuted}`}>
              <span>Subtotal ({totals.totalQty} Items)</span>
              <span>₹{totals.taxableValue.toFixed(2)}</span>
            </div>

            <div className={`flex justify-between ${textMuted}`}>
              <span>GST Tax</span>
              <span>₹{totals.totalTax.toFixed(2)}</span>
            </div>

            {totals.totalDiscount > 0 && (
              <div className="flex justify-between font-bold text-emerald-600 dark:text-emerald-400">
                <span className="flex items-center gap-1">
                  <MdDiscount size={15} /> Scheme Savings
                </span>
                <span>-₹{totals.totalDiscount.toFixed(2)}</span>
              </div>
            )}
          </div>

          {/* GRAND TOTAL DUE */}
          <div
            className={`pt-4 border-t-2 border-dashed ${receiptBorder} flex items-end justify-between`}
          >
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-slate-400 block">
                Total Payable
              </span>
              <span className="text-base font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                Grand Total
              </span>
            </div>
            <span className="text-5xl font-black text-blue-600 dark:text-blue-400 tracking-tighter leading-none">
              ₹{totals.grandTotal.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
