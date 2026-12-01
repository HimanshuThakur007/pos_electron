import React, { useMemo } from "react";
import BaseModal from "../common/BaseModal";
import { useTableNavigation } from "../../hooks/useTableNavigation";
import { Td, Kbd, ActionButton } from "../common/TableHelpers";

interface ReprintModalProps {
  show: boolean;
  onClose: () => void;
  transactions: any[];
  theme: "light" | "dark";
  onPrint: (transaction: any) => void;
  isPrinting?: boolean;
  reprintingBillNo?: string | null;
}

interface ReprintRowProps {
  tx: any;
  index: number;
  isSelected: boolean;
  theme: "light" | "dark";
  onSelect: (index: number) => void;
  onPrint: (transaction: any) => void;
  isPrinting?: boolean;
  reprintingBillNo?: string | null;
}

const ReprintRow = React.memo(
  ({ tx, index, isSelected, theme, onSelect, onPrint, isPrinting, reprintingBillNo }: ReprintRowProps) => {
    const isDark = theme === "dark";
    const isAnyPrinting = Boolean(isPrinting || reprintingBillNo);

    const payment = useMemo(() => {
      let cash = 0;
      let card = 0;
      let upi = 0;
      let gv = 0;

      let paymentsArr = [];
      if (typeof tx.payments === "string") {
        try {
          paymentsArr = JSON.parse(tx.payments);
        } catch (e) {}
      } else if (Array.isArray(tx.payments)) {
        paymentsArr = tx.payments;
      }

      if (paymentsArr && paymentsArr.length > 0) {
        paymentsArr.forEach((p: any) => {
          const mode = (p.mode || "").toLowerCase();
          const amount = Number(p.amount || 0);
          if (mode === "cash") cash += amount;
          else if (mode === "card") card += amount;
          else if (mode === "upi") upi += amount;
          else if (mode === "gv") gv += amount;
        });
      } else {
        const mode = (tx.payment_mode || "cash").toLowerCase();
        const amount = Number(tx.grand_total || 0);
        if (mode === "cash") cash += amount;
        else if (mode === "card") card += amount;
        else if (mode === "upi") upi += amount;
        else if (mode === "gv") gv += amount;
      }

      return { cash, card, upi, gv };
    }, [tx.payments, tx.payment_mode, tx.grand_total]);

    return (
      <tr
        id={`reprint-row-${index}`}
        className={`border-b last:border-0 transition-colors cursor-pointer ${
          isDark ? "border-slate-700" : "border-slate-200"
        } ${
          isSelected
            ? isDark
              ? "bg-slate-700"
              : "bg-blue-50"
            : isDark
              ? "hover:bg-slate-800/50"
              : "hover:bg-gray-50"
        } ${isAnyPrinting ? "opacity-60 cursor-not-allowed pointer-events-none" : ""}`}
        onClick={() => !isAnyPrinting && onSelect(index)}
        onDoubleClick={() => !isAnyPrinting && onPrint(tx)}
      >
        <Td className="font-mono text-sm">{tx.bill_no}</Td>
        <Td className="text-sm">
          {new Date(tx.created_at).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })}
        </Td>
        <Td className="text-sm">{tx.customer_name || "Walk-in"}</Td>
        <Td className="text-center text-sm">{tx.total_qty || 0}</Td>
        <Td className="text-right font-bold text-sm">
          {Number(tx.grand_total || 0).toFixed(2)}
        </Td>
        <Td className="text-right text-sm">{payment.cash.toFixed(2)}</Td>
        <Td className="text-right text-sm">{payment.card.toFixed(2)}</Td>
        <Td className="text-right text-sm">{payment.upi.toFixed(2)}</Td>
        <Td className="text-right text-sm">{payment.gv.toFixed(2)}</Td>
        <Td className="text-center">
          <ActionButton
            isSelected={isSelected}
            isDark={isDark}
            disabled={isAnyPrinting}
            onClick={(e) => {
              e.stopPropagation();
              if (!isAnyPrinting) onPrint(tx);
            }}
          >
            Print
          </ActionButton>
        </Td>
      </tr>
    );
  },
);

const COLUMNS = [
  { label: "Bill No" },
  { label: "Date" },
  { label: "Customer" },
  { label: "Qty", className: "text-center" },
  { label: "Net Amt", className: "text-end" },
  { label: "Cash", className: "text-end" },
  { label: "Card", className: "text-end" },
  { label: "Upi", className: "text-end" },
  { label: "GV", className: "text-end" },
  { label: "Action", className: "text-center" },
];

const ReprintModal: React.FC<ReprintModalProps> = ({
  show,
  onClose,
  transactions,
  theme,
  onPrint,
  isPrinting,
  reprintingBillNo,
}) => {
  const isDark = theme === "dark";

  const { selectedIndex, setSelectedIndex } = useTableNavigation(
    transactions,
    onPrint,
    onClose,
    show,
    "reprint-row",
  );

  const totals = useMemo(() => {
    let qty = 0;
    let grandTotal = 0;
    let cash = 0;
    let card = 0;
    let upi = 0;
    let gv = 0;

    transactions.forEach((tx) => {
      qty += Number(tx.total_qty || 0);
      grandTotal += Number(tx.grand_total || 0);

      let paymentsArr = [];
      if (typeof tx.payments === "string") {
        try {
          paymentsArr = JSON.parse(tx.payments);
        } catch (e) {}
      } else if (Array.isArray(tx.payments)) {
        paymentsArr = tx.payments;
      }

      if (paymentsArr && paymentsArr.length > 0) {
        paymentsArr.forEach((p: any) => {
          const mode = (p.mode || "").toLowerCase();
          const amount = Number(p.amount || 0);
          if (mode === "cash") cash += amount;
          else if (mode === "card") card += amount;
          else if (mode === "upi") upi += amount;
          else if (mode === "gv") gv += amount;
        });
      } else {
        const mode = (tx.payment_mode || "cash").toLowerCase();
        const amount = Number(tx.grand_total || 0);
        if (mode === "cash") cash += amount;
        else if (mode === "card") card += amount;
        else if (mode === "upi") upi += amount;
        else if (mode === "gv") gv += amount;
      }
    });

    return { qty, grandTotal, cash, card, upi, gv };
  }, [transactions]);

  const footer = useMemo(
    () => (
      <div className={`text-sm ${isDark ? "text-gray-400" : "text-gray-500"}`}>
        <Kbd>↑</Kbd> <Kbd>↓</Kbd> Navigate &nbsp;
        <Kbd>Enter</Kbd> Print &nbsp;
        <Kbd>Esc</Kbd> Close
      </div>
    ),
    [isDark],
  );

  const thClass = isDark
    ? "bg-slate-900 text-gray-400 border-slate-700"
    : "bg-gray-50 text-gray-700 border-slate-200";

  return (
    <BaseModal
      show={show}
      onClose={onClose}
      title="Reprint Last 5 Bills"
      subTitle="Select a bill to reprint (Enter)"
      theme={theme}
      footer={footer}
      width="1100px"
    >
      {transactions.length === 0 ? (
        <div
          className={`text-center py-10 ${isDark ? "text-gray-500" : "text-gray-400"}`}
        >
          <p className="mb-0">No bills found.</p>
        </div>
      ) : (
        <div className="flex-1 overflow-auto" style={{ maxHeight: "60vh" }}>
          <table
            className={`w-full text-sm text-left ${isDark ? "text-gray-300" : "text-gray-600"}`}
          >
            <thead className={`sticky top-0 z-10 uppercase text-xs ${thClass}`}>
              <tr>
                {COLUMNS.map((col, index) => (
                  <th
                    key={index}
                    className={`px-4 py-3 font-semibold border-b ${isDark ? "border-slate-700" : "border-slate-200"} ${col.className || ""}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx, index) => (
                <ReprintRow
                  key={tx.id}
                  tx={tx}
                  index={index}
                  isSelected={index === selectedIndex}
                  theme={theme}
                  onSelect={setSelectedIndex}
                  onPrint={onPrint}
                  isPrinting={isPrinting}
                  reprintingBillNo={reprintingBillNo}
                />
              ))}
            </tbody>
            <tfoot className={`sticky bottom-0 z-10 ${isDark ? "bg-slate-900" : "bg-white"}`}>
              <tr className={`border-t font-bold ${isDark ? "border-slate-700 text-gray-300 bg-slate-900/80" : "border-slate-200 text-gray-700 bg-gray-50/80"}`}>
                <td colSpan={3} className="px-4 py-3 text-sm font-bold">Total</td>
                <Td className="text-center text-sm">{totals.qty}</Td>
                <Td className="text-right text-sm">{totals.grandTotal.toFixed(2)}</Td>
                <Td className="text-right text-sm">{totals.cash.toFixed(2)}</Td>
                <Td className="text-right text-sm">{totals.card.toFixed(2)}</Td>
                <Td className="text-right text-sm">{totals.upi.toFixed(2)}</Td>
                <Td className="text-right text-sm">{totals.gv.toFixed(2)}</Td>
                <Td></Td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </BaseModal>
  );
};

export default ReprintModal;
