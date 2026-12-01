import { PAYMENT_NULL_FIELDS } from "./syncConfig.js";
import { convertToIST, getDynamicDateRanges } from "./syncUtils.js";

export function parseCartItems(tx) {
  if (!tx.cart_items) return [];
  if (Array.isArray(tx.cart_items)) return tx.cart_items;
  try {
    return JSON.parse(tx.cart_items);
  } catch {
    console.warn(`⚠️ Cart items parse error for bill ${tx.bill_no}`);
    return [];
  }
}

export function extractPincode(address) {
  if (!address) return null;
  const match = address.match(/\b\d{6}\b/);
  return match ? match[0] : null;
}

export function formatPaymentEntry(p, tx, fyCode, istTime) {
  const d = getDynamicDateRanges(istTime);
  const isSaleReturn =
    tx.doc_type === 3 ||
    tx.doc_type === "3" ||
    tx.is_sale_return ||
    (tx.bill_no && String(tx.bill_no).startsWith("R"));
  return {
    ...PAYMENT_NULL_FIELDS,
    id: p.id ?? null,
    invoice_no: p.invoice_no ?? tx.bill_no,
    branch_code: p.branch_code ?? tx.branch_code,
    terminal_code: p.counter_code ?? tx.terminal_code,
    financial_year: p.financial_year ?? tx.financial_year ?? d.financial_year,
    fin_year: p.fin_year ?? tx.fin_year ?? d.fin_year,
    fy_code: p.fy_code ?? fyCode,
    month_range: p.month_range ?? tx.month_range ?? d.month_range,
    hour_range: p.hour_range ?? tx.hour_range ?? d.hour_range,
    mode: isSaleReturn ? "CN" : (p.mode ?? "cash"),
    amount: Number(p.amount) || 0,
    paytm_rrn: p.paytm_rrn ?? p.rrn ?? null,
    rrn: p.rrn ?? p.paytm_rrn ?? null,
    status: p.status ?? "success",
    synced: p.synced ?? 0,
    created_at:
      convertToIST(p.created_at ?? p.pos_created_at ?? null) || istTime,
    updated_at: p.updated_at ? convertToIST(p.updated_at) : istTime,
  };
}

export function buildFallbackPayment(tx, fyCode, istTime) {
  const d = getDynamicDateRanges(istTime);
  const isSaleReturn =
    tx.doc_type === 3 ||
    tx.doc_type === "3" ||
    tx.is_sale_return ||
    (tx.bill_no && String(tx.bill_no).startsWith("R"));
  return {
    ...PAYMENT_NULL_FIELDS,
    id: null,
    invoice_no: tx.bill_no,
    branch_code: tx.branch_code,
    terminal_code: tx.terminal_code,
    financial_year: tx.financial_year ?? d.financial_year,
    fin_year: tx.fin_year ?? d.fin_year,
    fy_code: fyCode,
    month_range: tx.month_range ?? d.month_range,
    hour_range: tx.hour_range ?? d.hour_range,
    mode: isSaleReturn ? "CN" : (tx.payment_mode ?? "cash"),
    amount: Number(tx.amount_received ?? tx.grand_total) || 0,
    status: "success",
    synced: 0,
    created_at: istTime,
    updated_at: istTime,
  };
}

export function formatTransactionPayload(tx, fyCode) {
  const parsedCart = parseCartItems(tx);
  const istTime = convertToIST(tx.time ?? null);
  const d = getDynamicDateRanges(istTime);
  const isB2B = tx.bill_no?.startsWith("B") ?? false;
  const isSaleReturn =
    tx.doc_type === 3 ||
    tx.doc_type === "3" ||
    tx.is_sale_return ||
    (tx.bill_no && String(tx.bill_no).startsWith("R"));
  const taxRegion = tx.tax_region ?? "CGST/SGST";

  const payments =
    Array.isArray(tx.payments) && tx.payments.length > 0
      ? tx.payments.map((p) => formatPaymentEntry(p, tx, fyCode, istTime))
      : [buildFallbackPayment(tx, fyCode, istTime)];

  const uniqueModes = [...new Set(payments.map((p) => p.mode || "cash"))];
  const tender_mode = isSaleReturn
    ? "CN"
    : tx.tender_mode || (uniqueModes.length > 1 ? "split" : uniqueModes[0]);

  let total_cgst = 0;
  let total_sgst = 0;
  let total_igst = 0;

  if (taxRegion === "IGST") {
    total_igst = Number(tx.total_tax) || 0;
  } else {
    total_cgst = (Number(tx.total_tax) || 0) / 2;
    total_sgst = (Number(tx.total_tax) || 0) / 2;
  }
  return {
    idempotency_key: `TXN_${tx.id}_${tx.bill_no}`,
    invoice_no: tx.bill_no,
    invoice_source: "offline",
    branch: tx.branch_code,
    doc_type: tx.doc_type ?? (isB2B ? 2 : isSaleReturn ? 3 : 1),
    mod: "offline",
    tender_mode: tender_mode,
    counter: tx.terminal_code,
    user_id: Number(tx.cashier_id) || null,
    customer_id: Number(tx.customer_id) || 1,
    financial_year: tx.financial_year ?? d.financial_year,
    fin_year: tx.fin_year ?? d.fin_year,
    fy_code: fyCode,
    month_range: tx.month_range ?? d.month_range,
    hour_range: tx.hour_range ?? d.hour_range,
    pos_bill_saved_at: istTime,
    tax_region: taxRegion,
    gst_details: {
      gst_number: tx.gst_number ?? null,
      gst_address: tx.gst_address ?? null,
      company_name: tx.company_name ?? null,
      gst_email: tx.gst_email ?? null,
      gst_mobile: tx.gst_mobile ?? null,
      state: taxRegion === "IGST" ? "IGST" : "SGST/CGST",
      pincode: extractPincode(tx.gst_address),
    },
    summary: {
      qty: Number(tx.total_qty) || 0,
      taxable: (Number(tx.taxable_value) || 0).toFixed(2),
      tax: (Number(tx.total_tax) || 0).toFixed(2),
      discount: (Number(tx.total_discount) || 0).toFixed(2),
      total: (Number(tx.grand_total) || 0).toFixed(2),
      skuCount: parsedCart.length,
      total_discount: (Number(tx.total_discount) || 0).toFixed(2),
      total_tax: (Number(tx.total_tax) || 0).toFixed(2),
      round_off: (Math.abs(Number(tx.round_off)) < 0.001
        ? 0
        : Number(tx.round_off)
      ).toFixed(2),
      total_sgst: total_sgst.toFixed(2),
      total_cgst: total_cgst.toFixed(2),
      total_igst: total_igst.toFixed(2),
    },
    cart: parsedCart.map((item) => {
      const taxAmount = Number(item.tax_amount) || 0;
      const isIgst = taxRegion === "IGST";
      return {
        item_code: item.itemCode ?? item.item_code,
        item_name: item.itemName ?? item.item_name,
        print_desc: item.printDesc ?? item.itemName ?? "ITEM",
        scheme_code: item.schm_camp_grp ?? null,
        schm_type: item.schm_type ?? null,
        offer_type: item.offerType ?? item.offer_type ?? null,
        qty: Number(item.qty) || 1,
        coupon_discount_amt: Number(item.coupon_discount_amt) || 0,
        coupon_offer_type: item.coupon_offer_type ?? null,
        rate: (Number(item.rate ?? item.price) || 0).toFixed(2),
        tax_percent: Number(item.tax) || 0,
        discount: (item.isDiscountTotal
          ? Number(item.discount)
          : 0
        ).toFixed(2),
        taxable_amount: (Number(item.taxable_amount) || 0).toFixed(2),
        tax_amount: taxAmount.toFixed(2),
        sgst_amount: (isIgst ? 0 : taxAmount / 2).toFixed(2),
        cgst_amount: (isIgst ? 0 : taxAmount / 2).toFixed(2),
        igst_amount: (isIgst ? taxAmount : 0).toFixed(2),
        subtotal: Math.round(
          Number(item.subtotal) ||
          Number(item.total) ||
          (item.isDiscountTotal
            ? Number(item.rate ?? item.price) * (Number(item.qty) || 1) -
              Number(item.discount)
            : (Number(item.rate ?? item.price) - Number(item.discount)) *
              (Number(item.qty) || 1))
        ).toFixed(2),
        scanned_at: istTime,
      };
    }),
    payments,
  };
}
