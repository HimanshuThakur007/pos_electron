import React, { useState, useRef, useEffect } from "react";
import {
  BarChart3,
  FileText,
  Printer,
  Building2,
  RefreshCcw,
  FolderSync,
  Hash,
  Package,
  Tag,
  ChevronDown,
  LayoutGrid,
  Check,
  Sparkles,
} from "lucide-react";

export type TabType =
  | "syncActions"
  | "retailBills"
  | "b2bBills"
  | "retailSync"
  | "b2bSync"
  | "invoiceSeries"
  | "stocks"
  | "schemes"
  | "comparisonData"
  | "salesReport"
  | "testPrint";

export interface TabItem {
  id: TabType;
  label: string;
  category: "analytics" | "sales" | "sync" | "master";
  icon: React.ElementType;
  description?: string;
}

const CATEGORIES = [
  { id: "all", label: "All Views", icon: LayoutGrid },
  { id: "analytics", label: "Analytics & Reports", icon: BarChart3 },
  { id: "sales", label: "Invoices & Sales", icon: Printer },
  { id: "sync", label: "Sync Trackers", icon: RefreshCcw },
  { id: "master", label: "Master Data", icon: Package },
];

const TABS: TabItem[] = [
  {
    id: "syncActions",
    label: "Sync Control Center",
    category: "sync",
    icon: RefreshCcw,
    description: "Master manual sync actions for catalog, stock, schemes & configs",
  },
  {
    id: "testPrint",
    label: "Test Printing",
    category: "sales",
    icon: Printer,
    description: "Thermal receipt test printing with dummy data",
  },
  {
    id: "comparisonData",
    label: "Comparison Data",
    category: "analytics",
    icon: BarChart3,
    description: "Cloud vs Local SQLite records comparison",
  },
  {
    id: "salesReport",
    label: "Sales Report",
    category: "analytics",
    icon: FileText,
    description: "Detailed sales summary and invoice list",
  },
  {
    id: "retailBills",
    label: "Sale Bills Print",
    category: "sales",
    icon: Printer,
    description: "Retail sale bills print and reprint history",
  },
  {
    id: "b2bBills",
    label: "B2B Bills Print",
    category: "sales",
    icon: Building2,
    description: "B2B tax invoice receipts and company bills",
  },
  {
    id: "invoiceSeries",
    label: "Invoice Sync Data",
    category: "sales",
    icon: Hash,
    description: "Financial year invoice series synchronization",
  },
  {
    id: "retailSync",
    label: "Sales Sync Tracker",
    category: "sync",
    icon: RefreshCcw,
    description: "Real-time retail transaction sync status log",
  },
  {
    id: "b2bSync",
    label: "B2B Sync Tracker",
    category: "sync",
    icon: FolderSync,
    description: "B2B sync queue and server payload status",
  },
  {
    id: "stocks",
    label: "Stocks Data",
    category: "master",
    icon: Package,
    description: "Branch inventory, SKU quantities and lot MRPs",
  },
  {
    id: "schemes",
    label: "Schemes Data",
    category: "master",
    icon: Tag,
    description: "Promotions, active offers and discount schemes",
  },
];

interface DashboardTabsProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}

export default function DashboardTabs({
  activeTab,
  setActiveTab,
}: DashboardTabsProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredTabs =
    selectedCategory === "all"
      ? TABS
      : TABS.filter((tab) => tab.category === selectedCategory);

  const activeTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];

  return (
    <div className="bg-slate-50/80 border-b border-slate-200/80 px-3.5 py-2 shrink-0 space-y-2">
      {/* TOP ROW: Category Filter Pills & Future-Proof Dropdown Menu */}
      <div className="flex items-center justify-between gap-2">
        {/* Category Pills */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          {CATEGORIES.map((cat) => {
            const IconComp = cat.icon;
            const count =
              cat.id === "all"
                ? TABS.length
                : TABS.filter((t) => t.category === cat.id).length;
            const isCatActive = selectedCategory === cat.id;

            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isCatActive
                    ? "bg-slate-800 text-white shadow-2xs"
                    : "bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <IconComp size={13} className={isCatActive ? "text-blue-400" : "text-slate-400"} />
                <span>{cat.label}</span>
                <span
                  className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-mono ${
                    isCatActive
                      ? "bg-slate-700 text-slate-200"
                      : "bg-slate-100 text-slate-500 border border-slate-200/60"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* FUTURE-PROOF DROPDOWN SELECTOR ("Browse Views ▾") */}
        <div className="relative shrink-0" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            className="h-7 px-3 rounded-lg bg-white border border-slate-200/90 text-slate-700 text-[11px] font-bold hover:bg-slate-100 hover:border-slate-300 active:scale-[0.98] transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
            title="Browse all available dashboard views"
          >
            <Sparkles size={13} className="text-amber-500" />
            <span className="max-w-[120px] truncate">{activeTabMeta.label}</span>
            <ChevronDown
              size={13}
              className={`text-slate-400 transition-transform duration-200 ${
                isDropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* DROPDOWN MENU PANEL */}
          {isDropdownOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1.5 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-1.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Select Dashboard View
                </span>
                <span className="text-[9.5px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                  {TABS.length} Modules
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto py-1">
                {CATEGORIES.filter((c) => c.id !== "all").map((cat) => {
                  const categoryTabs = TABS.filter(
                    (t) => t.category === cat.id,
                  );
                  return (
                    <div key={cat.id} className="px-1 py-1">
                      <div className="px-2 py-1 text-[9.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <cat.icon size={11} className="text-slate-400" />
                        <span>{cat.label}</span>
                      </div>
                      {categoryTabs.map((tab) => {
                        const IconComponent = tab.icon;
                        const isCurrent = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => {
                              setActiveTab(tab.id);
                              setIsDropdownOpen(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                              isCurrent
                                ? "bg-blue-50 text-blue-700 font-bold"
                                : "text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <IconComponent
                                size={14}
                                className={
                                  isCurrent ? "text-blue-600" : "text-slate-400"
                                }
                              />
                              <div className="min-w-0">
                                <div className="truncate text-[11px]">
                                  {tab.label}
                                </div>
                                {tab.description && (
                                  <div className="text-[9.5px] text-slate-400 font-normal truncate">
                                    {tab.description}
                                  </div>
                                )}
                              </div>
                            </div>
                            {isCurrent && (
                              <Check size={14} className="text-blue-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECOND ROW: Filtered Active Tab Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 border-t border-slate-200/50 pt-1.5">
        {filteredTabs.map((tab) => {
          const IconComponent = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`h-7 px-3 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isActive
                  ? "bg-blue-600 text-white shadow-2xs shadow-blue-500/20 scale-[1.01]"
                  : "bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100 hover:border-slate-300"
              }`}
            >
              <IconComponent
                size={13}
                className={isActive ? "text-white" : "text-slate-500"}
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
