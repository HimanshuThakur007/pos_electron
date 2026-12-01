/**
 * backgroundSync.js — Facade entry point for Background Sync Service.
 * Re-exports core sync operations from the modular ./sync/ service directory.
 */

export {
  startBackgroundSync,
  triggerSync,
  syncSpecificTransaction,
  runSync,
  formatTransactionPayload,
  formatPaymentEntry,
  buildFallbackPayment,
  parseCartItems,
  convertToIST,
  getDynamicDateRanges,
  sendStatusToRenderer,
} from "./sync/index.js";
