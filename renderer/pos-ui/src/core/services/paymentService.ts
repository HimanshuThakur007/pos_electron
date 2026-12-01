export interface PaymentSplitPayload {
  cashAmount: number;
  upiAmount: number;
  cardAmount: number;
  totalAmount: number;
}

export function calculatePaymentBalance(grandTotal: number, amountReceived: number): number {
  const total = Number(grandTotal || 0);
  const received = Number(amountReceived || 0);
  return Math.max(0, received - total);
}

export function validatePaymentAmounts(
  grandTotal: number,
  cash: number = 0,
  card: number = 0,
  upi: number = 0,
): { isValid: boolean; totalReceived: number; balance: number } {
  const total = Number(grandTotal || 0);
  const totalReceived = Number(cash || 0) + Number(card || 0) + Number(upi || 0);
  const balance = calculatePaymentBalance(total, totalReceived);
  return {
    isValid: totalReceived >= total,
    totalReceived,
    balance,
  };
}
