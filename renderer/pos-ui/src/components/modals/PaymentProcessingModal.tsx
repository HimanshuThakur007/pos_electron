import React from "react";
import { CreditCard } from "lucide-react";

interface PaymentProcessingModalProps {
  show: boolean;
  theme?: "light" | "dark";
  message?: string;
}

const PaymentProcessingModal: React.FC<PaymentProcessingModalProps> = ({
  show,
  theme = "light",
  message,
}) => {
  if (!show) return null;

  const isDark = theme === "dark";

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/80 backdrop-blur-md select-none animate-in fade-in duration-200">
      <div
        className={`flex flex-col items-center justify-center p-8 rounded-3xl shadow-2xl max-w-sm w-full mx-4 text-center border relative overflow-hidden ${
          isDark
            ? "bg-slate-900 text-white border-slate-700"
            : "bg-white text-slate-900 border-slate-100"
        }`}
      >
        {/* Animated Top Accent Bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 animate-pulse" />

        {/* Animated Spinner & Icon */}
        <div className="relative w-20 h-20 mx-auto mb-4 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-4 border-blue-500/20 border-t-blue-600 animate-spin" />
          <div className="w-12 h-12 rounded-full bg-blue-500/10 text-blue-600 flex items-center justify-center shadow-xs">
            <CreditCard size={26} className="animate-pulse" />
          </div>
        </div>

        <h3 className="text-xl font-extrabold tracking-tight mb-2">
          Processing Payment...
        </h3>
        <p
          className={`text-xs font-semibold px-3.5 py-1.5 rounded-full inline-block font-mono border ${
            isDark
              ? "bg-slate-800 text-blue-400 border-slate-700"
              : "bg-blue-50 text-blue-600 border-blue-100"
          }`}
        >
          {message || "Please wait while the transaction is being completed."}
        </p>

        <div className="mt-5 w-full bg-slate-200/50 rounded-full h-1.5 overflow-hidden">
          <div className="bg-blue-600 h-full w-2/3 animate-pulse rounded-full" />
        </div>
      </div>
    </div>
  );
};

export default PaymentProcessingModal;
