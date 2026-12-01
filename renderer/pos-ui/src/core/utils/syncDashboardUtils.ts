import { type TabType } from "../../features/syncDashboard/DashboardTabs";

export const formatDateTimeIST = (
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

export const getColSpan = (activeTab: TabType, fullData: { stocks: any[]; schemes: any[] }) => {
  if (activeTab === "invoiceSeries") return 8;
  if (activeTab === "comparisonData") return 2;
  if (activeTab === "stocks") {
    return fullData.stocks && fullData.stocks.length > 0
      ? Object.keys(fullData.stocks[0]).length
      : 4;
  }
  if (activeTab === "schemes") {
    return fullData.schemes && fullData.schemes.length > 0
      ? Object.keys(fullData.schemes[0]).length
      : 4;
  }
  if (activeTab === "retailBills" || activeTab === "b2bBills") {
    return 10;
  }
  return 5;
};

export const getStockKeys = (activeTab: TabType, stocks: any[]) => {
  if (activeTab === "stocks" && stocks && stocks.length > 0) {
    return Object.keys(stocks[0]);
  }
  return ["Item_Name", "LogicUserCode", "Lot_MRP", "Stock_Qty"];
};

export const getSchemeKeys = (activeTab: TabType, schemes: any[]) => {
  if (activeTab === "schemes" && schemes && schemes.length > 0) {
    return Object.keys(schemes[0]);
  }
  return ["schm_camp_grp", "description", "start_date", "end_date"];
};

export const filterActiveData = (
  activeTab: TabType,
  fullData: {
    transactions: any[];
    invoiceSeries: any[];
    stocks: any[];
    schemes: any[];
    schemeAnalytics: any;
    itemAnalytics: any;
  },
  searchTerm: string,
) => {
  let data: any[] = [];
  const term = searchTerm?.toLowerCase() || "";

  if (activeTab === "retailBills" || activeTab === "b2bBills") {
    const isB2BTab = activeTab === "b2bBills";
    data = (fullData.transactions || []).filter((tx: any) => {
      const isTxB2B =
        tx.bill_no?.startsWith("B") ||
        tx.doc_type === 2 ||
        tx.doc_type === "2";
      return isB2BTab ? isTxB2B : !isTxB2B;
    });
  } else if (activeTab === "retailSync" || activeTab === "b2bSync") {
    const isB2BTab = activeTab === "b2bSync";
    data = (fullData.transactions || []).filter((tx: any) => {
      const isTxB2B =
        tx.bill_no?.startsWith("B") ||
        tx.doc_type === 2 ||
        tx.doc_type === "2";
      return tx.sync_status !== 1 && (isB2BTab ? isTxB2B : !isTxB2B);
    });
  } else if (activeTab === "invoiceSeries") {
    data = fullData.invoiceSeries || [];
  } else if (activeTab === "stocks") {
    data = fullData.stocks || [];
  } else if (activeTab === "schemes") {
    data = fullData.schemes || [];
  } else if (activeTab === "comparisonData") {
    if (fullData.schemeAnalytics) {
      const {
        totalSchemes,
        totalAppliedItems,
        schemeTypeWiseCount,
        totalSchemeTypeWiseCount,
        groupNameWiseCount,
        appliedGroupNameWiseCount,
      } = fullData.schemeAnalytics;

      data = [
        { Metric: "Total Schemes", Count: totalSchemes || 0 },
        {
          Metric: "Total Schemes (API)",
          Count: fullData.schemeAnalytics?.apiCount || 0,
        },
        {
          Metric: "Total Schemes (Local DB)",
          Count: fullData.schemeAnalytics?.localDbCount || 0,
        },
        ...(totalSchemeTypeWiseCount || []).map((x: any) => ({
          Metric: `Total Scheme Type: ${x.schm_type_label || x.schm_type}`,
          Count: x.count,
        })),
        { Metric: "Total Applied Items", Count: totalAppliedItems || 0 },
        ...(schemeTypeWiseCount || []).map((x: any) => ({
          Metric: `Applied Scheme Type: ${x.schm_type_label || x.schm_type}`,
          Count: x.count,
        })),
        ...(groupNameWiseCount || []).map((x: any) => ({
          Metric: `Total Group Name: ${x.group_name}`,
          Count: x.count,
        })),
        ...(appliedGroupNameWiseCount || []).map((x: any) => ({
          Metric: `Applied Group Name: ${x.group_name}`,
          Count: x.count,
        })),
        {
          Metric: "Total Items (API)",
          Count: fullData.itemAnalytics?.apiCount || 0,
        },
        {
          Metric: "Total Items (Local DB)",
          Count: fullData.itemAnalytics?.localDbCount || 0,
        },
      ];
    }
  }

  if (term) {
    data = data.filter((item: any) => {
      return Object.values(item).some((val) => {
        if (val === null || val === undefined) return false;
        if (typeof val === "object") {
          return JSON.stringify(val).toLowerCase().includes(term);
        }
        return String(val).toLowerCase().includes(term);
      });
    });
  }
  return data;
};
