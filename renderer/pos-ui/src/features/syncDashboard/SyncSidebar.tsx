import React, { useState } from "react";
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
  ChevronLeft,
  ChevronRight,
  Search,
  // LayoutDashboard,
} from "lucide-react";
import { type TabType } from "./DashboardTabs";

export interface NavCategory {
  id: string;
  title: string;
  items: {
    id: TabType;
    label: string;
    icon: React.ElementType;
    badge?: string;
  }[];
}

const NAV_CATEGORIES: NavCategory[] = [
  {
    id: "analytics",
    title: "Analytics & Reports",
    items: [
      { id: "comparisonData", label: "Comparison Data", icon: BarChart3 },
      {
        id: "salesReport",
        label: "Sales Report",
        icon: FileText,
        badge: "Live",
      },
    ],
  },
  {
    id: "sales",
    title: "Invoices & Sales",
    items: [
      { id: "testPrint", label: "Test Printing", icon: Printer, badge: "Test" },
      { id: "retailBills", label: "Sale Bill", icon: Printer },
      { id: "b2bBills", label: "B2B Bill", icon: Building2 },
      { id: "invoiceSeries", label: "Invoice Sync Data", icon: Hash },
    ],
  },
  {
    id: "sync",
    title: "Sync Trackers & Actions",
    items: [
      {
        id: "syncActions",
        label: "Sync Control",
        icon: RefreshCcw,
        badge: "Master",
      },
      { id: "retailSync", label: "Sales Sync Tracker", icon: RefreshCcw },
      { id: "b2bSync", label: "B2B Sync Tracker", icon: FolderSync },
    ],
  },
  {
    id: "master",
    title: "Master Data",
    items: [
      { id: "stocks", label: "Stocks Data", icon: Package },
      { id: "schemes", label: "Schemes Data", icon: Tag },
    ],
  },
];

interface SyncSidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}

export default function SyncSidebar({
  activeTab,
  setActiveTab,
}: SyncSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCategories = NAV_CATEGORIES.map((cat) => ({
    ...cat,
    items: cat.items.filter((item) =>
      item.label.toLowerCase().includes(searchQuery.toLowerCase().trim()),
    ),
  })).filter((cat) => cat.items.length > 0);

  return (
    <aside
      className={`bg-white border-r border-slate-200/80 flex flex-col shrink-0 transition-all duration-300 select-none z-20 ${
        isCollapsed ? "w-16" : "w-60"
      }`}
    >
      {/* SEARCH STRIP & COLLAPSE TOGGLE (NO SIDEBAR HEADER) */}
      <div className="p-2 border-b border-slate-100 shrink-0 flex items-center gap-1.5">
        {!isCollapsed && (
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search modules..."
              className="w-full h-7.5 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 pl-7 text-[11px] font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1.5 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
            />
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
          </div>
        )}

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0 ${
            isCollapsed ? "mx-auto" : ""
          }`}
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* NAVIGATION ITEMS LIST */}
      <div className="flex-1 overflow-y-auto p-2 space-y-4 no-scrollbar">
        {filteredCategories.map((category) => (
          <div key={category.id} className="space-y-1">
            {!isCollapsed && (
              <div className="px-2 py-1 text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400">
                {category.title}
              </div>
            )}

            <div className="space-y-0.5">
              {category.items.map((item) => {
                const IconComponent = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    title={isCollapsed ? item.label : undefined}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer group ${
                      isActive
                        ? "bg-blue-600 text-white shadow-2xs shadow-blue-500/20 font-bold"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    } ${isCollapsed ? "justify-center px-0" : ""}`}
                  >
                    <IconComponent
                      size={16}
                      className={`shrink-0 transition-transform group-hover:scale-110 ${
                        isActive
                          ? "text-white"
                          : "text-slate-400 group-hover:text-slate-600"
                      }`}
                    />

                    {!isCollapsed && (
                      <span className="truncate min-w-0 flex-1 text-left">
                        {item.label}
                      </span>
                    )}

                    {!isCollapsed && item.badge && (
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wider ${
                          isActive
                            ? "bg-blue-500 text-white"
                            : "bg-blue-50 text-blue-600 border border-blue-200/60"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* FOOTER METRIC / HELP STRIP */}
      {/* {!isCollapsed && (
        <div className="p-3 border-t border-slate-100 bg-slate-50/60 text-[10px] text-slate-500 flex items-center justify-between shrink-0">
          <span className="font-semibold text-slate-600">POS Modules</span>
          <span className="font-mono font-bold px-1.5 py-0.2 rounded bg-slate-200/70 text-slate-700">
            v2.4
          </span>
        </div>
      )} */}
    </aside>
  );
}
