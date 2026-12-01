import { useState } from "react";
import {
  Printer,
  Sparkles,
  RefreshCw,
  Building2,
  ShoppingBag,
  CreditCard,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  executePrintReceipt,
  formatDateDDMMYYYY,
} from "../../hooks/usePosPrinting";

export default function TestPrintViewer() {
  const [isPrinting, setIsPrinting] = useState(false);

  // DUMMY TEST RECEIPT DATA
  const dummyReceiptData = {
    isTestPrint: true,
    storeDetails: {
      name: "MARKET NINETY NINE PVT LTD. (TESTING)",
      address: "Pacific Mall, Jasola, New Delhi (Test Store)",
      phone: "011-47366100",
      gstin: "07AAACA1234A1Z5",
      cin: "U18204DL2008PTC175779",
    },
    billDetails: {
      billNo: "TEST-BILL-9999",
      date: formatDateDDMMYYYY(new Date()),
      cashier: "TEST CASHIER (ADMIN)",
      customerName: "TEST CUSTOMER (WALK-IN)",
      customerMobile: "9999999999",
      paymentMode: "CASH (TEST)",
      transactionRef: "TEST-TXN-REF-001",
      customerGstin: "",
      isB2B: false,
      isTestPrint: true,
    },
    cart: [
      {
        itemCode: "10000001",
        itemName: "TEST ITEM 1 - COTTON TOWEL (TEST)",
        printDesc: "TEST ITEM 1 - COTTON TOWEL",
        qty: 2,
        price: 100.0,
        discount: 20.0,
        isDiscountTotal: true,
        subtotal: 180.0,
        tax: 5, // GST 5%
        hsn_code: "610990",
      },
      {
        itemCode: "10000002",
        itemName: "TEST ITEM 2 - CERAMIC MUG (TEST)",
        printDesc: "TEST ITEM 2 - CERAMIC MUG",
        qty: 1,
        price: 150.0,
        discount: 0.0,
        isDiscountTotal: true,
        subtotal: 150.0,
        tax: 12, // GST 12%
        hsn_code: "691200",
      },
      {
        itemCode: "10000003",
        itemName: "TEST ITEM 3 - GLASS BOTTLE (TEST)",
        printDesc: "TEST ITEM 3 - GLASS BOTTLE",
        qty: 3,
        price: 99.0,
        discount: 27.0,
        isDiscountTotal: true,
        subtotal: 270.0,
        tax: 18, // GST 18%
        hsn_code: "701090",
      },
    ],
    totals: {
      totalQty: 6,
      grossAmount: 647.0,
      totalDiscount: 47.0,
      taxableValue: 535.45,
      totalTax: 64.55,
      roundOff: 0.0,
      grandTotal: 600.0,
      amountReceived: 600.0,
      balance: 0.0,
    },
  };

  const handlePrintTest = async () => {
    setIsPrinting(true);
    const toastId = toast.loading("Sending test receipt to thermal printer...");

    try {
      const result = await executePrintReceipt(dummyReceiptData);
      if (result?.status === "success") {
        toast.success(
          "Test receipt printed successfully! (Header shows TEST PRINTING)",
          { id: toastId },
        );
      } else {
        toast.error(
          result?.message ||
            "Failed to print test receipt. Check thermal printer connection.",
          { id: toastId },
        );
      }
    } catch (err: any) {
      console.error("Test print error:", err);
      toast.error(`Test print failed: ${err.message || err}`, { id: toastId });
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-3 p-4 overflow-y-auto bg-slate-50/60">
      {/* TEST PRINTING NOTICE BANNER */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-xs">
            <Sparkles size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-extrabold text-sm text-slate-900">
                TEST PRINTING MODULE
              </h4>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-500 text-white shadow-2xs">
                Dummy Data
              </span>
            </div>
            <p className="text-xs text-slate-600 font-medium mt-0.5">
              Use this screen to test raw ESC/POS thermal printing. Printed
              receipts will explicitly show{" "}
              <strong className="text-amber-800 font-mono">
                TEST PRINTING
              </strong>{" "}
              at the top header.
            </p>
          </div>
        </div>

        {/* PRINT ACTION BUTTON */}
        <button
          onClick={handlePrintTest}
          disabled={isPrinting}
          className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-blue-500/20 transition-all cursor-pointer disabled:opacity-50"
        >
          {isPrinting ? (
            <RefreshCw size={16} className="animate-spin text-white" />
          ) : (
            <Printer size={16} />
          )}
          <span>
            {isPrinting ? "Printing Test Receipt..." : "Print Test Receipt"}
          </span>
        </button>
      </div>

      {/* DUMMY RECEIPT PREVIEW PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        {/* STORE & BILL SUMMARY CARD */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Building2 size={15} className="text-blue-600" /> Store & Bill
              Info
            </h5>
            <span className="text-[9.5px] font-mono font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
              DUMMY
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Invoice No:</span>
              <span className="font-mono font-bold text-slate-900">
                {dummyReceiptData.billDetails.billNo}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Date:</span>
              <span className="font-bold text-slate-800">
                {dummyReceiptData.billDetails.date}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Cashier:</span>
              <span className="font-semibold text-slate-800">
                {dummyReceiptData.billDetails.cashier}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Customer:</span>
              <span className="font-semibold text-slate-800">
                {dummyReceiptData.billDetails.customerName}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Store:</span>
              <span className="font-semibold text-slate-800">
                {dummyReceiptData.storeDetails.name}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GSTIN:</span>
              <span className="font-mono text-slate-800">
                {dummyReceiptData.storeDetails.gstin}
              </span>
            </div>
          </div>
        </div>

        {/* TOTALS & PAYMENT CARD */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard size={15} className="text-emerald-600" /> Totals &
              Payment
            </h5>
            <span className="text-[9.5px] font-mono font-bold bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200/60">
              VERIFIED
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Total Qty:</span>
              <span className="font-bold text-slate-900">
                {dummyReceiptData.totals.totalQty} pcs
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Gross Sale Value:</span>
              <span className="font-semibold text-slate-800">
                ₹{dummyReceiptData.totals.grossAmount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Taxable Amount:</span>
              <span className="font-semibold text-slate-800">
                ₹{dummyReceiptData.totals.taxableValue.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>CGST:</span>
              <span className="font-semibold text-slate-800">
                ₹{(dummyReceiptData.totals.totalTax / 2).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>SGST:</span>
              <span className="font-semibold text-slate-800">
                ₹{(dummyReceiptData.totals.totalTax / 2).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Total Discount:</span>
              <span className="font-semibold text-amber-700">
                -₹{dummyReceiptData.totals.totalDiscount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-sm text-slate-900">
              <span>Net Payable:</span>
              <span className="text-blue-600">
                ₹{dummyReceiptData.totals.grandTotal.toFixed(2)}
              </span>
            </div>
            <div className="text-center font-bold text-[10px] text-slate-600 italic">
              (Rupees Six Hundred Only)
            </div>
          </div>
        </div>

        {/* THERMAL PRINT STATUS CARD */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Printer size={15} className="text-indigo-600" /> Thermal Header
              Check
            </h5>
            <span className="text-[9.5px] font-bold bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-200/60">
              RAW ESC/POS
            </span>
          </div>

          <div className="bg-slate-900 text-slate-200 p-3 rounded-xl font-mono text-[11px] space-y-1.5 leading-relaxed">
            <div className="text-amber-400 font-bold text-center">
              *** TEST PRINTING ***
            </div>
            <div className="text-center text-slate-400 text-[10px]">
              MARKET NINETY NINE PVT LTD.
            </div>
            <div className="text-slate-400 text-[9.5px] border-t border-slate-800 pt-1.5">
              Invoice No: TEST-BILL-9999
            </div>
            <div className="text-slate-400 text-[9.5px]">
              Date: {dummyReceiptData.billDetails.date}
            </div>
            <div className="text-slate-400 text-[9.5px]">
              Items: 3 | Qty: 6 | Disc: ₹47.00
            </div>
            <div className="text-emerald-400 font-bold text-right pt-1 border-t border-slate-800">
              Net Payable: ₹600.00
            </div>
          </div>
        </div>
      </div>

      {/* DUMMY ITEMS TABLE PREVIEW */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200/70 flex items-center justify-between">
          <h5 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <ShoppingBag size={15} className="text-blue-600" /> Dummy Cart Items
            ({dummyReceiptData.cart.length})
          </h5>
          <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
            GST Rates Tested: 5%, 12%, 18%
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/70 border-b border-slate-200 text-[10.5px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="px-3.5 py-2.5">#</th>
                <th className="px-3.5 py-2.5">Barcode / Code</th>
                <th className="px-3.5 py-2.5">Item Description</th>
                <th className="px-3.5 py-2.5 text-center">HSN</th>
                <th className="px-3.5 py-2.5 text-center">Qty</th>
                <th className="px-3.5 py-2.5 text-right">MRP Rate</th>
                <th className="px-3.5 py-2.5 text-right">Discount</th>
                <th className="px-3.5 py-2.5 text-center">GST %</th>
                <th className="px-3.5 py-2.5 text-right">Net Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dummyReceiptData.cart.map((item, idx) => {
                const itemNetTotal = (item.price - item.discount) * item.qty;
                return (
                  <tr key={idx} className="hover:bg-slate-50/80">
                    <td className="px-3.5 py-2.5 text-slate-400 font-bold">
                      {idx + 1}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono font-bold text-slate-800">
                      {item.itemCode}
                    </td>
                    <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                      {item.itemName}
                    </td>
                    <td className="px-3.5 py-2.5 text-center font-mono text-slate-600">
                      {item.hsn_code}
                    </td>
                    <td className="px-3.5 py-2.5 text-center font-extrabold text-slate-900">
                      {item.qty}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-medium text-slate-800">
                      ₹{item.price.toFixed(2)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-medium text-amber-700">
                      {item.discount > 0
                        ? `-₹${item.discount.toFixed(2)}`
                        : "₹0.00"}
                    </td>
                    <td className="px-3.5 py-2.5 text-center font-bold text-blue-700">
                      {item.tax}%
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-bold text-slate-900">
                      ₹{itemNetTotal.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
