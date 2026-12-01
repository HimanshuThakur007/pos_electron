export const modeStyles = {
  cash: {
    active:
      "bg-emerald-50 border-emerald-500 text-emerald-800 ring-1 ring-emerald-500 shadow-md scale-[1.02]",
    container: "bg-emerald-50/50 border-emerald-200",
    btn: "from-emerald-500 to-emerald-600 focus:ring-emerald-500",
    iconClass: "text-emerald-600",
    inputFocus:
      "focus:ring-emerald-500 focus:border-emerald-500 focus:bg-emerald-50",
    label: "Cash",
  },
  card: {
    active:
      "bg-blue-50 border-blue-500 text-blue-800 ring-1 ring-blue-500 shadow-md scale-[1.02]",
    container: "bg-blue-50/50 border-blue-200",
    btn: "from-blue-500 to-blue-600 focus:ring-blue-500",
    iconClass: "text-blue-600",
    inputFocus: "focus:ring-blue-500 focus:border-blue-500 focus:bg-blue-50",
    label: "Card",
  },
  upi: {
    active:
      "bg-purple-50 border-purple-500 text-purple-800 ring-1 ring-purple-500 shadow-md scale-[1.02]",
    container: "bg-purple-50/50 border-purple-200",
    btn: "from-purple-500 to-purple-600 focus:ring-purple-500",
    iconClass: "text-purple-600",
    inputFocus:
      "focus:ring-purple-500 focus:border-purple-500 focus:bg-purple-50",
    label: "UPI",
  },
  split: {
    active:
      "bg-amber-50 border-amber-500 text-amber-900 ring-1 ring-amber-500 shadow-md scale-[1.02]",
    container: "bg-amber-50/50 border-amber-200",
    btn: "from-amber-500 to-amber-600 focus:ring-amber-500",
    iconClass: "text-amber-600",
    inputFocus: "focus:ring-amber-500 focus:border-amber-500 focus:bg-amber-50",
    label: "Split",
  },
  gv: {
    active:
      "bg-rose-50 border-rose-500 text-rose-800 ring-1 ring-rose-500 shadow-md scale-[1.02]",
    container: "bg-rose-50/50 border-rose-200",
    btn: "from-rose-500 to-rose-600 focus:ring-rose-500",
    iconClass: "text-rose-600",
    inputFocus: "focus:ring-rose-500 focus:border-rose-500 focus:bg-rose-50",
    label: "Gift Voucher",
  },
};

export interface ClassicPaymentModalProps {
  show: boolean;
  onClose: () => void;
  tenderMode: string;
  setTenderMode: (mode: string) => void;
  amountReceived: string;
  setAmountReceived: (val: string) => void;
  transactionRef?: string;
  setTransactionRef?: (val: string) => void;
  grandTotal: number;
  roundOff?: number;
  giftVoucher?: any;
  setGiftVoucher?: (gv: any | null) => void;
  gvInput?: string;
  setGvInput?: (code: string) => void;
  onValidateGv?: () => void;
  isValidatingGv?: boolean;
  onConfirm: (splitPayments?: any[]) => void;
  isSavingBill?: boolean;
  invoiceNo?: string;
}

export interface PaytmEcrResult {
  success: boolean;
  data?: any;
  error?: string;
  merchantTxnId?: string;
  txnTime?: string;
  mid?: string;
  tid?: string;
}
