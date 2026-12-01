import React from "react";
import {
  MonitorSmartphone,
  ArrowLeftRight,
  Briefcase,
  RefreshCcw,
  Truck,
  ArrowRight,
} from "lucide-react";

export const MENU_ITEMS = [
  {
    key: "1",
    shortcutKey: "1",
    title: "Sale Billing",
    badge: "Primary Billing",
    description:
      "Create new sales, scan items, manage cart discounts, and generate printable receipts.",
    path: "/pos",
    icon: MonitorSmartphone,
    cardBg: "from-blue-600/5 via-blue-500/5 to-transparent",
    hoverBorder: "hover:border-blue-400/80",
    hoverShadow: "hover:shadow-[0_20px_40px_-15px_rgba(59,130,246,0.25)]",
    bgGlow: "bg-blue-500",
    badgeBg: "bg-blue-50 text-blue-700 border-blue-200",
    iconBg: "bg-gradient-to-br from-blue-500 to-indigo-600 shadow-blue-500/30",
  },
  {
    key: "2",
    shortcutKey: "2",
    title: "Sync Dashboard",
    badge: "Master Data",
    description:
      "Manage master data syncs and view locally available offline branches and schemes.",
    path: "/sync-dashboard",
    icon: RefreshCcw,
    cardBg: "from-emerald-600/5 via-teal-500/5 to-transparent",
    hoverBorder: "hover:border-emerald-400/80",
    hoverShadow: "hover:shadow-[0_20px_40px_-15px_rgba(16,185,129,0.25)]",
    bgGlow: "bg-emerald-500",
    badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
    iconBg:
      "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/30",
  },
  {
    key: "3",
    shortcutKey: "3",
    title: "Sale Return",
    badge: "Returns & Refund",
    description:
      "Process customer returns, adjust previous invoices, and manage refund documentation.",
    path: "/sale-return",
    icon: ArrowLeftRight,
    cardBg: "from-purple-600/5 via-fuchsia-500/5 to-transparent",
    hoverBorder: "hover:border-purple-400/80",
    hoverShadow: "hover:shadow-[0_20px_40px_-15px_rgba(168,85,247,0.25)]",
    bgGlow: "bg-purple-500",
    badgeBg: "bg-purple-50 text-purple-700 border-purple-200",
    iconBg:
      "bg-gradient-to-br from-purple-500 to-purple-700 shadow-purple-500/30",
  },
  {
    key: "4",
    shortcutKey: "4",
    title: "B2B Sale",
    badge: "Wholesale & Tax",
    description:
      "Process wholesale transactions, manage bulk pricing, and generate B2B invoices.",
    path: "/b2b-sale",
    icon: Briefcase,
    cardBg: "from-amber-600/5 via-orange-500/5 to-transparent",
    hoverBorder: "hover:border-amber-400/80",
    hoverShadow: "hover:shadow-[0_20px_40px_-15px_rgba(245,158,11,0.25)]",
    bgGlow: "bg-amber-500",
    badgeBg: "bg-amber-50 text-amber-700 border-amber-200",
    iconBg:
      "bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/30",
  },
  {
    key: "5",
    shortcutKey: "5",
    title: "Exchange",
    badge: "Item Swap",
    description:
      "Handle item exchanges, manage price differences, and update inventory seamlessly.",
    path: "/exchange",
    icon: RefreshCcw,
    cardBg: "from-rose-600/5 via-pink-500/5 to-transparent",
    hoverBorder: "hover:border-rose-400/80",
    hoverShadow: "hover:shadow-[0_20px_40px_-15px_rgba(244,63,94,0.25)]",
    bgGlow: "bg-rose-500",
    badgeBg: "bg-rose-50 text-rose-700 border-rose-200",
    iconBg: "bg-gradient-to-br from-rose-500 to-pink-600 shadow-rose-500/30",
  },
  {
    key: "6",
    shortcutKey: "6",
    title: "Stock Transfer",
    badge: "Inter-Branch",
    description:
      "Initiate and track stock movements between branches or warehouses.",
    path: "/stock-transfer",
    icon: Truck,
    cardBg: "from-cyan-600/5 via-blue-500/5 to-transparent",
    hoverBorder: "hover:border-cyan-400/80",
    hoverShadow: "hover:shadow-[0_20px_40px_-15px_rgba(6,182,212,0.25)]",
    bgGlow: "bg-cyan-500",
    badgeBg: "bg-cyan-50 text-cyan-700 border-cyan-200",
    iconBg: "bg-gradient-to-br from-cyan-500 to-blue-600 shadow-cyan-500/30",
  },
];

interface MainMenuGridProps {
  onItemClick: (item: any) => void;
  buttonRefs: React.MutableRefObject<(HTMLButtonElement | null)[]>;
  firstButtonRef: React.MutableRefObject<HTMLButtonElement | null>;
}

export default function MainMenuGrid({
  onItemClick,
  buttonRefs,
  firstButtonRef,
}: MainMenuGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4.5 2xl:gap-6 w-full max-w-6xl 2xl:max-w-[1500px]">
      {MENU_ITEMS.map((item, index) => {
        const Icon = item.icon;
        return (
          <button
            key={item.path}
            ref={(el) => {
              buttonRefs.current[index] = el;
              if (index === 0) {
                firstButtonRef.current = el;
              }
            }}
            onClick={() => onItemClick(item)}
            className={`group relative overflow-hidden rounded-2xl bg-gradient-to-b ${item.cardBg} bg-white border border-slate-200/90 p-4 sm:p-5 2xl:p-6 transition-all duration-300 ease-out transform-gpu hover:-translate-y-1.5 hover:bg-white text-left flex flex-col justify-between min-h-[140px] sm:min-h-[160px] 2xl:min-h-[190px] focus:outline-none focus:ring-4 focus:ring-blue-400/30 focus:border-blue-400 shadow-sm hover:shadow-xl ${item.hoverBorder} ${item.hoverShadow}`}
          >
            {/* Top Glow Accent Bar */}
            <div
              className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${item.iconBg} opacity-80 group-hover:opacity-100 transition-opacity duration-300`}
            />

            {/* Top Row: Icon + Feature Badge */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shadow-md transition-all duration-300 group-hover:scale-105 ${item.iconBg}`}
                >
                  <Icon size={20} className="text-white sm:hidden" />
                  <Icon size={22} className="text-white hidden sm:block" />
                </div>

                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md border shadow-2xs ${item.badgeBg}`}
                >
                  {item.badge}
                </span>
              </div>

              <h2 className="text-base sm:text-lg 2xl:text-xl font-black text-slate-900 mb-1 tracking-tight group-hover:text-blue-600 transition-colors">
                {item.title}
              </h2>
              <p className="text-slate-500 text-[11px] sm:text-xs 2xl:text-sm leading-snug sm:leading-relaxed line-clamp-2 font-medium">
                {item.description}
              </p>
            </div>

            {/* Bottom Arrow Bar */}
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] sm:text-xs font-bold text-slate-400 group-hover:text-blue-600 transition-colors">
              <span className="tracking-wide">Launch Module</span>
              <div className="w-6 h-6 rounded-full bg-slate-50 group-hover:bg-blue-50 border border-slate-200/80 group-hover:border-blue-200 flex items-center justify-center transition-colors">
                <ArrowRight
                  size={13}
                  className="transform transition-transform duration-300 group-hover:translate-x-0.5 text-slate-400 group-hover:text-blue-600"
                />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
