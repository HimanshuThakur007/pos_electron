import config from "../../config.cjs";

const { API_BASE_URL2 } = config;

// Sync intervals
export const SYNC_INTERVAL_MS = 60_000; // normal background interval (60s)
export const IDLE_INTERVAL_MS = 5 * 60_000; // slow down when queue is empty (5min)
export const BUSY_INTERVAL_MS = 5_000; // fast drain when full batch returned (5s)

// Jitter windows — spread 300 terminals so they don't wake up together
export const STARTUP_JITTER_MS = 45_000; // 0–45s random delay at app start
export const SCHEDULE_JITTER_MS = 30_000; // 0–30s added to every scheduled sync
export const TRIGGER_JITTER_LARGE_MS = 30_000; // triggerSync jitter for queue >= 3
export const TRIGGER_JITTER_SMALL_MS = 10_000; // triggerSync jitter for last 1–2 bills
export const TRIGGER_MIN_DELAY_MS = 3_000; // minimum delay before any triggered sync

// Cooldowns & limits
export const TRIGGER_COOLDOWN_MS = 20_000; // min gap between two triggered syncs (large queue)
export const BATCH_SIZE = 10; // max transactions per API call
export const MAX_RETRY_ATTEMPTS = 3;
export const CONCURRENCY_LIMIT = 1; // sequential pushes within one batch to prevent connection bursting
export const FETCH_TIMEOUT_MS = 30_000;
export const ONLINE_CHECK_TIMEOUT_MS = 3_000;

// Circuit breaker
export const CIRCUIT_BREAKER_PAUSE_MS = 120_000; // 2-min cooldown when tripped
export const CIRCUIT_BREAKER_RECHECK_MS = 10_000; // poll interval while breaker is open
export const CRITICAL_FAILURE_THRESHOLD = 0.5; // >50% failure rate trips the breaker
export const CONSECUTIVE_FAILURES_TO_TRIP = 3;

// Backoff caps
export const BACKOFF_SERVER_ERROR_FACTOR = 3;
export const BACKOFF_TIMEOUT_FACTOR = 1.5;
export const BACKOFF_OTHER_FACTOR = 2;
export const BACKOFF_MAX_SERVER_MS = 60_000;
export const BACKOFF_MAX_TIMEOUT_MS = 15_000;
export const BACKOFF_MAX_OTHER_MS = 30_000;
export const BACKOFF_RESET_MS = 1_000;

// API endpoints
export const PUSH_API_URL = `${API_BASE_URL2}/pos/central/push-transactions-1`;
export const PUSH_FAILED_API_URL = `${API_BASE_URL2}/pos/push-failed-sync-1`;

// Payment field defaults
export const PAYMENT_NULL_FIELDS = {
  edc_terminal_id: null,
  edc_tid: null,
  edc_mid: null,
  upi_vpa: null,
  paytm_merchant_txn_id: null,
  paytm_order_id: null,
  paytm_rrn: null,
  paytm_response_code: null,
  paytm_response_msg: null,
  issuer_masked_card_no: null,
  issuing_bank_name: null,
  pay_method: null,
  rrn: null,
  auth_code: null,
  card_last4: null,
};

// Logger
const IS_PROD = process.env.NODE_ENV === "production";

export const Logger = {
  debug: (...a) => {
    if (!IS_PROD) console.log(...a);
  },
  info: (...a) => console.log(...a),
  warn: (...a) => console.warn(...a),
  error: (...a) => console.error(...a),
};
