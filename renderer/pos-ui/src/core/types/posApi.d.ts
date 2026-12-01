export interface PosApiInterface {
  getBranchesCount?: () => Promise<number>;
  getSchemesCount?: () => Promise<number>;
  getItemsCount?: () => Promise<number>;
  getStockCount?: (branchCode: string) => Promise<number>;
  getOtpCount?: () => Promise<number>;
  getEdcCount?: (branchCode?: string) => Promise<number>;
  getEdcConfig?: (branchCode?: string, terminalCode?: string) => Promise<any>;
  getAllEdcConfigs?: () => Promise<any[]>;
  getTransactions?: (params?: { branch_code?: string; fy_code?: string }) => Promise<any[]>;
  getAllInvoiceSeries?: (fyCode?: string) => Promise<any[]>;
  getSchemeAnalytics?: () => Promise<any>;
  getItemAnalytics?: () => Promise<any>;
  syncItems?: (force?: boolean) => Promise<any>;
  syncStock?: (branchCode: string, force?: boolean) => Promise<any>;
  syncSchemes?: (force?: boolean) => Promise<any>;
  syncBranches?: (force?: boolean) => Promise<any>;
  syncEdc?: (branchCode?: string, force?: boolean) => Promise<any>;
  syncSpecificTransaction?: (billNo: string, fyCode: string) => Promise<any>;
  saveBill?: (billData: any) => Promise<{ status: string; message?: string }>;
  getBranchByCode?: (code: string) => Promise<any>;
  getPendingSyncCount?: (fyCode: string, options?: any) => Promise<number>;
  exportSecureBackup?: (params: { jsonString: string; password: string; fileName: string }) => Promise<{ success: boolean; canceled?: boolean; filePath?: string; error?: string }>;
  triggerInvoiceSync?: () => Promise<any>;
  getAllStock?: () => Promise<any[]>;
  getAllStocks?: () => Promise<any[]>;
  getStockByLogicUserCodeSqlite?: (code: string) => Promise<any[]>;
  getAllSchemes?: () => Promise<any[]>;
  getSchemes?: () => Promise<any[]>;
  getAppSetting?: (key: string) => Promise<string | null>;
  saveAppSetting?: (key: string, value: string) => Promise<boolean>;
  [key: string]: any;
}

declare global {
  interface Window {
    posApi?: PosApiInterface;
  }
}
