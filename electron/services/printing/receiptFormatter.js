import { ThermalPrinter, PrinterTypes } from "node-thermal-printer";
import { line, center, leftRight, col, numberToWords, wrapText } from "./printUtils.js";
import { getThermalOrDefaultPrinter } from "./printerDevice.js";
import { printRawBuffer } from "./rawSpooler.js";

export async function printEscPosReceipt(data = {}) {
  const startTime = Date.now();
  console.log("🖨️ ESC/POS Print Data: [Processing]");

  try {
    const targetPrinter = await getThermalOrDefaultPrinter();
    const printerName = targetPrinter.name;

    const printer = new ThermalPrinter({
      type: PrinterTypes.EPSON,
      interface: "dummy",
      characterSet: "WPC1252",
      removeSpecialCharacters: false,
    });

    // Extract values safely with defaults
    const storeDetails = data?.storeDetails || {};
    const billDetails = data?.billDetails || {};
    const cart = Array.isArray(data?.cart) ? data.cart : [];
    const totals = data?.totals || {};

    const billNo = billDetails.billNo || "BILL-001";

    const formatDateDDMMYYYY = (raw) => {
      if (!raw) {
        const d = new Date();
        const day = String(d.getDate()).padStart(2, "0");
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
      }
      if (typeof raw === "string") {
        const trimmed = raw.trim();
        const ddmmMatch = trimmed.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
        if (ddmmMatch) {
          const [, p1, p2, p3] = ddmmMatch;
          if (parseInt(p1, 10) <= 31 && parseInt(p2, 10) <= 12) {
            return `${p1}/${p2}/${p3}`;
          }
        }
      }
      const d = new Date(raw);
      if (isNaN(d.getTime())) {
        const parts = String(raw)
          .trim()
          .split(/[\s,]+/);
        return parts[0] || String(raw);
      }
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    };

    const dateStr = formatDateDDMMYYYY(billDetails.date);
    const now = new Date();
    const time = now.toLocaleTimeString("en-IN");

    // Helper for safe number formatting
    const num = (v) =>
      typeof v === "number" && !isNaN(v) ? v : Number(v) || 0;
    const fmt = (v) => num(v).toFixed(2);

    // Helper for item discount & line total calculations
    const getItemCalculations = (item) => {
      const price = num(item?.price);
      const qty = num(item?.qty) || 1;
      const rawDisc = num(item?.discount);
      const couponAmt = num(item?.coupon_discount_amt);

      const subtotalVal =
        item?.subtotal !== undefined && item?.subtotal !== null
          ? num(item.subtotal)
          : item?.total !== undefined && item?.total !== null
            ? num(item.total)
            : null;

      let lineDisc = 0;
      let lineTotal = 0;

      if (
        subtotalVal !== null &&
        subtotalVal >= 0 &&
        (subtotalVal < price * qty || (subtotalVal === price * qty && rawDisc === 0))
      ) {
        lineTotal = subtotalVal;
        lineDisc = Math.max(0, price * qty - lineTotal);
      } else if (item?.isDiscountTotal) {
        lineDisc = rawDisc;
        if (couponAmt > 0 && Math.abs(rawDisc - couponAmt) === rawDisc) {
          lineDisc += couponAmt;
        }
        lineTotal = Math.max(0, price * qty - lineDisc);
      } else if (
        subtotalVal !== null &&
        subtotalVal >= 0 &&
        Math.abs((price - rawDisc) * qty - subtotalVal) < 0.05
      ) {
        lineDisc = rawDisc * qty;
        lineTotal = subtotalVal;
      } else if (item?.isDiscountTotal === false) {
        lineDisc = rawDisc * qty;
        lineTotal = Math.max(0, (price - rawDisc) * qty);
      } else {
        const totDisc = num(totals?.totalDiscount);
        if (totDisc > 0 && Math.abs(rawDisc * qty - totDisc) < 0.05 && qty > 1) {
          lineDisc = rawDisc * qty;
          lineTotal = Math.max(0, (price - rawDisc) * qty);
        } else {
          lineDisc = rawDisc;
          if (couponAmt > 0 && Math.abs(rawDisc - couponAmt) === rawDisc) {
            lineDisc += couponAmt;
          }
          lineTotal = Math.max(0, price * qty - lineDisc);
        }
      }

      return { price, qty, lineDisc, lineTotal };
    };

    // Initialize printer
    printer.raw(Buffer.from([0x1b, 0x40])); // ESC @: Initialize hardware registers
    printer.alignLeft();

    // ===== HEADER =====
    const isTestPrint = Boolean(
      data?.isTestPrint ||
      data?.is_test_print ||
      billDetails?.isTestPrint ||
      billDetails?.is_test_print,
    );
    const isReprint = Boolean(
      data?.isReprint ||
      data?.is_reprint ||
      billDetails?.isReprint ||
      billDetails?.is_reprint,
    );
    const isSaleReturn = Boolean(
      data?.isSaleReturn ||
      data?.is_sale_return ||
      billDetails?.isSaleReturn ||
      billDetails?.is_sale_return ||
      data?.doc_type === 3 ||
      data?.doc_type === "3" ||
      billDetails?.doc_type === 3 ||
      billDetails?.doc_type === "3" ||
      (billNo && String(billNo).startsWith("R")),
    );
    const invoiceTitle = isTestPrint
      ? "TEST PRINTING"
      : isSaleReturn
        ? isReprint
          ? "CREDIT NOTE DUPLICATE"
          : "CREDIT NOTE"
        : isReprint
          ? "TAX INVOICE DUPLICATE"
          : "TAX INVOICE";

    printer.bold(true);
    printer.println(center(invoiceTitle));
    printer.println(center(storeDetails.name || "MARKET NINETY NINE PVT LTD."));
    printer.bold(false);

    printer.println(
      center(storeDetails.address || "Pacific Mall, Jasola, New Delhi"),
    );
    printer.println(
      center(`GSTIN: ${storeDetails.gstin || "07AAACA1234A1Z5"}`),
    );
    printer.println(
      center(`CIN: ${storeDetails.cin || "U18204DL2008PTC175779"}`),
    );
    printer.println(center("info@market99.com, www.market99.com"));
    printer.println(
      center("Regd Off: D-153, Okhla Ph-1, N.D-20 Ph.No. 011-47366100"),
    );
    printer.println(center(`Contact: ${storeDetails.phone || "011-47366100"}`));

    printer.println(line());

    // ===== BILL =====
    printer.println(`Invoice No: ${billNo}`);
    printer.println(leftRight(`Date: ${dateStr}`, `Time: ${time}`));

    // ===== B2B Details =====
    const isB2B = Boolean(billDetails.isB2B || String(billNo).startsWith("B"));
    if (isB2B) {
      printer.println(line());
      printer.bold(true);
      printer.println(center("B2B INVOICE DETAILS"));
      printer.bold(false);
      if (billDetails.company_name) {
        printer.bold(true);
        printer.print("Party Name: ");
        printer.bold(false);
        printer.println(billDetails.company_name);
      }
      if (billDetails.gst_address) {
        printer.bold(true);
        printer.print("Address: ");
        printer.bold(false);
        printer.println(billDetails.gst_address);
      }
      if (billDetails.customerGstin) {
        printer.bold(true);
        printer.print("Party GST No: ");
        printer.bold(false);
        printer.println(billDetails.customerGstin);
      }
      if (billDetails.tax_region) {
        const taxType =
          billDetails.tax_region === "IGST" ? "IGST" : "CGST/SGST";
        printer.println(`GST Type: ${taxType}`);
      }
    }

    printer.println(line());

    // ===== TABLE HEADER (FIXED WIDTHS) =====
    printer.bold(true);
    printer.println(col("Description", 34) + col("Hsn", 14, "RIGHT"));
    printer.println(
      col("Barcode", 10) +
        col("Qty", 6, "CENTER") +
        col("Price", 10, "RIGHT") +
        col("Disc", 10, "RIGHT") +
        col("Amount", 12, "RIGHT"),
    );
    printer.bold(false);

    printer.println(line());

    // ===== ITEMS =====
    const grouped = {};
    cart.forEach((item) => {
      const rate = num(item?.tax);
      if (!grouped[rate]) grouped[rate] = [];
      grouped[rate].push(item);
    });

    const sortedRates = Object.keys(grouped).sort(
      (a, b) => Number(a) - Number(b),
    );

    for (const rate of sortedRates) {
      printer.bold(true);
      printer.println(`GST ${rate}%`);
      printer.bold(false);

      grouped[rate].forEach((item) => {
        const { price, qty, lineDisc, lineTotal } = getItemCalculations(item);
        const discStr = lineDisc > 0 ? `-${fmt(lineDisc)}` : "0.00";
        const descLines = wrapText(
          item?.printDesc ||
            item?.print_desc ||
            item?.itemName ||
            item?.item_name ||
            "Item",
          34,
        );

        descLines.forEach((lineText, i) => {
          printer.println(
            col(lineText, 34) +
              col(
                i === 0 ? String(item?.hsn_code || "610990").split(".")[0] : "",
                14,
                "RIGHT",
              ),
          );
        });

        printer.println(
          col(String(item?.itemCode || item?.item_code || ""), 10) +
            col(String(qty), 6, "CENTER") +
            col(fmt(price), 10, "RIGHT") +
            col(discStr, 10, "RIGHT") +
            col(fmt(lineTotal), 12, "RIGHT"),
        );

        printer.println(line());
      });
    }

    // ===== TOTAL =====
    const totalQty =
      totals.totalQty !== undefined
        ? totals.totalQty
        : cart.reduce((acc, i) => acc + num(i.qty), 0);
    const totalDisc =
      totals.totalDiscount !== undefined
        ? num(totals.totalDiscount)
        : cart.reduce((acc, i) => acc + getItemCalculations(i).lineDisc, 0);
    const grossAmt =
      totals.grossAmount !== undefined
        ? num(totals.grossAmount)
        : cart.reduce(
            (acc, i) =>
              acc +
              getItemCalculations(i).price * getItemCalculations(i).qty,
            0,
          );
    const totalTax = totals.totalTax !== undefined ? totals.totalTax : 0;
    const roundOff = totals.roundOff !== undefined ? totals.roundOff : 0;
    const grandTotal = totals.grandTotal !== undefined ? totals.grandTotal : 0;
    const amtReceived =
      totals.amountReceived !== undefined ? totals.amountReceived : grandTotal;
    const balance =
      totals.balance !== undefined ? totals.balance : amtReceived - grandTotal;

    // Compute Taxable Amount, CGST, SGST, IGST if not provided explicitly in totals
    let taxableAmt = totals.taxableAmount || totals.taxableValue || 0;
    let totalCgst = totals.totalCgst || totals.cgstAmount || 0;
    let totalSgst = totals.totalSgst || totals.sgstAmount || 0;
    let totalIgst = totals.totalIgst || totals.igstAmount || 0;

    if (!taxableAmt || (!totalCgst && !totalIgst)) {
      let calcTaxable = 0;
      let calcTax = 0;
      cart.forEach((item) => {
        const rate = num(item?.tax);
        const { lineTotal } = getItemCalculations(item);
        const itemTaxable = lineTotal / (1 + rate / 100);
        const itemTax = lineTotal - itemTaxable;
        calcTaxable += itemTaxable;
        calcTax += itemTax;
      });
      if (!taxableAmt) taxableAmt = calcTaxable;
      const effectiveTax = totalTax || calcTax;
      const isIGSTRegion = billDetails.tax_region === "IGST";
      if (isIGSTRegion) {
        if (!totalIgst) totalIgst = effectiveTax;
      } else {
        if (!totalCgst) totalCgst = effectiveTax / 2;
        if (!totalSgst) totalSgst = effectiveTax / 2;
      }
    }

    printer.bold(true);
    printer.println(
      col(`Items:${cart.length}`, 16) +
        col(`Qty:${totalQty}`, 16) +
        col(`Disc:${fmt(totalDisc)}`, 16),
    );
    printer.bold(false);

    printer.println(line());

    // Print Sequence: Gross Sale Value -> Taxable Amount -> CGST & SGST -> Total Discount -> Round Off -> Net Payable -> Net Payable in Words
    printer.println(leftRight("Gross Sale Value", fmt(grossAmt)));
    printer.println(leftRight("Taxable Amount", fmt(taxableAmt)));

    const isIGSTRegion = billDetails.tax_region === "IGST";
    if (isIGSTRegion) {
      printer.println(leftRight("IGST", fmt(totalIgst || totalTax)));
    } else {
      printer.println(leftRight("CGST", fmt(totalCgst)));
      printer.println(leftRight("SGST", fmt(totalSgst)));
    }

    printer.println(leftRight("Total Discount", fmt(totalDisc)));
    printer.println(leftRight("Round Off", fmt(roundOff)));

    printer.bold(true);
    printer.println(leftRight("Net Payable", fmt(grandTotal)));
    printer.bold(false);

    const words = numberToWords(grandTotal);
    if (words) {
      printer.bold(true);
      printer.println(center(`(${words})`));
      printer.bold(false);
    }

    printer.println(leftRight("Received Amount", fmt(amtReceived)));
    printer.println(leftRight("Balance Paid", fmt(balance)));

    printer.println(line());

    // ===== PAYMENT =====
    printer.bold(true);
    printer.println(center("Payment Details"));
    printer.bold(false);

    printer.println(
      col("Type", 12) +
        col("Reference No", 20, "CENTER") +
        col("Amount", 16, "RIGHT"),
    );

    printer.println(
      col(billDetails.paymentMode || "CASH", 12) +
        col(billDetails.transactionRef || "xxxxxxxxxxx", 20, "CENTER") +
        col(fmt(amtReceived || grandTotal), 16, "RIGHT"),
    );

    printer.println(line());

    // ===== TAX SUMMARY =====
    printer.bold(true);
    printer.println(center("Tax Summary"));
    printer.bold(false);

    const isIGST = billDetails.tax_region === "IGST";

    if (isIGST) {
      printer.println(
        col("Rate", 6) +
          col("Taxable", 14, "RIGHT") +
          col("IGST", 14, "RIGHT") +
          col("Total", 14, "RIGHT"),
      );
    } else {
      printer.println(
        col("Rate", 6) +
          col("Taxable", 12, "RIGHT") +
          col("CGST", 10, "RIGHT") +
          col("SGST", 10, "RIGHT") +
          col("Total", 10, "RIGHT"),
      );
    }

    const gstMap = {};
    cart.forEach((item) => {
      const rate = num(item?.tax);
      const { lineTotal } = getItemCalculations(item);
      const taxable = lineTotal / (1 + rate / 100);
      const tax = lineTotal - taxable;

      if (!gstMap[rate]) gstMap[rate] = { taxable: 0, tax: 0 };
      gstMap[rate].taxable += taxable;
      gstMap[rate].tax += tax;
    });

    Object.keys(gstMap).forEach((rate) => {
      const { taxable, tax } = gstMap[rate];

      if (isIGST) {
        printer.println(
          col(rate + "%", 6) +
            col(fmt(taxable), 14, "RIGHT") +
            col(fmt(tax), 14, "RIGHT") +
            col(fmt(taxable + tax), 14, "RIGHT"),
        );
      } else {
        printer.println(
          col(rate + "%", 6) +
            col(fmt(taxable), 12, "RIGHT") +
            col(fmt(tax / 2), 10, "RIGHT") +
            col(fmt(tax / 2), 10, "RIGHT") +
            col(fmt(taxable + tax), 10, "RIGHT"),
        );
      }
    });

    printer.println(line());

    // ===== FOOTER =====
    printer.println(
      "Any exchange will have to be made with in 30 days of Purchase in Sealed Original Packing.(12 TO 4 PM ONLY) No Guarantee/Warranty on Electrical/Electronic Items.",
    );

    if (isTestPrint) {
      printer.println(line());
      printer.bold(true);
      printer.println(center("*** THIS IS A TEST PRINTING RECEIPT ***"));
      printer.println(center("FOR HARDWARE VERIFICATION ONLY"));
      printer.bold(false);
    }

    printer.println(line());

    printer.bold(true);
    printer.println(center("THANK YOU FOR SHOPPING WITH US."));
    printer.println(center("HERE IS SOMETHING EXTRA FOR YOU!"));
    printer.println(center("SHOP AT WWW.MARKET99.COM"));
    printer.println(center("GET FLAT 10% OFF ON ORDERS OF RS.1499"));
    printer.println(center("USE CODE"));
    printer.bold(false);

    printer.println(center("| B84292KW65 |"));
    printer.println(center("**Coupon is Valid for 30 Days **"));
    printer.println(center("Thank you for shopping with us!"));

    printer.cut();

    const buffer = printer.getBuffer();
    const bufferTime = Date.now();
    await printRawBuffer(buffer, printerName);

    const endTime = Date.now();
    console.log(
      `⏱️ Print Speed: Buffer generated in ${bufferTime - startTime}ms, Sent to spooler in ${endTime - bufferTime}ms (Total: ${endTime - startTime}ms)`,
    );

    return {
      status: "success",
      printerName,
      duration: (endTime - startTime).toString(),
    };
  } catch (err) {
    console.error("❌ PRINT ERROR:", err);
    return {
      status: "error",
      message: err.message || "Failed to print receipt",
    };
  }
}
