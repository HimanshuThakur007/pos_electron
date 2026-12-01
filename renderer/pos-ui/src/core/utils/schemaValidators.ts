import { z } from "zod";

export const SaleReturnHistoryRowSchema = z.object({
  invoice_no: z.string().optional(),
  item_code: z.string().optional(),
  item_name: z.string().optional(),
  print_desc: z.string().optional(),
  scheme_code: z.string().nullable().optional(),
  qty: z.union([z.string(), z.number()]).optional(),
  rate: z.union([z.string(), z.number()]).optional(),
  tax: z.union([z.string(), z.number()]).optional(),
  discount: z.union([z.string(), z.number()]).optional(),
  subtotal: z.union([z.string(), z.number()]).optional(),
  created_at: z.string().optional(),
}).passthrough();

export const SaleReturnHistoryResponseSchema = z.object({
  status: z.boolean().default(false),
  rows: z.array(SaleReturnHistoryRowSchema).default([]),
}).passthrough();

export type SaleReturnHistoryRow = z.infer<typeof SaleReturnHistoryRowSchema>;
export type SaleReturnHistoryResponse = z.infer<typeof SaleReturnHistoryResponseSchema>;

export const validateSaleReturnHistoryResponse = (
  rawResponse: unknown,
): SaleReturnHistoryResponse => {
  const result = SaleReturnHistoryResponseSchema.safeParse(rawResponse);
  if (result.success) {
    return result.data;
  }
  console.warn("Zod schema validation notice:", result.error);
  if (rawResponse && typeof rawResponse === "object") {
    const raw = rawResponse as any;
    return {
      status: Boolean(raw.status),
      rows: Array.isArray(raw.rows) ? raw.rows : [],
    };
  }
  return { status: false, rows: [] };
};

export const LoginResponseSchema = z.object({
  success: z.boolean().optional(),
  status: z.boolean().optional(),
  token: z.string().optional(),
  access_token: z.string().optional(),
  user: z.any().optional(),
  data: z.any().optional(),
}).passthrough();

export const validateLoginResponse = (rawResponse: unknown) => {
  const result = LoginResponseSchema.safeParse(rawResponse);
  if (result.success) {
    const data = result.data;
    return {
      success: Boolean(data.success || data.status),
      token: data.token || data.access_token || "",
      user: data.user || data.data || null,
    };
  }
  return { success: false, token: "", user: null };
};
