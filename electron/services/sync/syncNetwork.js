import os from "os";
import {
  FETCH_TIMEOUT_MS,
  PUSH_FAILED_API_URL,
  MAX_RETRY_ATTEMPTS,
  Logger,
} from "./syncConfig.js";
import { extractErrorSummary } from "./syncUtils.js";
import {
  markTransactionFailed,
  incrementSyncAttempts,
} from "../../repositories/transaction.sqlite.repo.js";

export async function fetchWithTimeout(url, options, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    const contentType = response.headers.get("content-type") || "";
    let body = null;
    try {
      body = contentType.includes("application/json")
        ? await response.json()
        : await response.text();
    } catch {
      /* leave null */
    }
    return { ok: response.ok, status: response.status, body };
  } finally {
    clearTimeout(timer);
  }
}

export function postJSON(url, payload, token, timeoutMs) {
  return fetchWithTimeout(
    url,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    },
    timeoutMs,
  );
}

export async function pushFailedSync(tx, payload, errorMessage, token, fyCode) {
  const failedPayload = {
    local_queue_id: String(tx.id),
    ref_id: tx.bill_no,
    type: "transaction",
    payload,
    local_status: "failed",
    retry_count: (tx.sync_attempts ?? 0) + 1,
    error_message: errorMessage || "Unknown error",
    branch_code: tx.branch_code,
    counter_code: tx.terminal_code,
    user_id: Number(tx.cashier_id) || null,
    customer_id: null,
    invoice_no: tx.bill_no,
    fy_code: fyCode || tx.fy_code,
    failed_reason: errorMessage || "Central server unreachable",
    archived_from_device_uid: os.hostname().toLowerCase(),
  };
  console.log(
    "PUSH_FAILED_API_URL request body:",
    JSON.stringify(failedPayload, null, 2),
  );
  try {
    const { ok, status } = await postJSON(
      PUSH_FAILED_API_URL,
      failedPayload,
      token,
      15_000,
    );
    if (ok) {
      Logger.debug(
        `✅ Logged failed payload for ${tx.bill_no} to fallback API`,
      );
    } else {
      Logger.warn(`⚠️ Fallback API rejected ${tx.bill_no} (HTTP ${status})`);
    }
  } catch (err) {
    Logger.error(
      `❌ Network error while logging fallback for ${tx?.bill_no}:`,
      err.message,
    );
  }
}

export async function handleHttpFailure(tx, payload, status, body, token, fyCode) {
  const errSummary = extractErrorSummary(body);
  const errMessage = `HTTP ${status} — ${errSummary}`;
  Logger.error(
    `❌ Server error for ${tx.bill_no} (HTTP ${status}):`,
    errSummary,
  );

  const nextAttempts = (tx.sync_attempts ?? 0) + 1;
  if ((status >= 400 && status < 500) || nextAttempts >= MAX_RETRY_ATTEMPTS) {
    markTransactionFailed(tx.id, fyCode);
  } else {
    incrementSyncAttempts(tx.id, fyCode);
  }

  await pushFailedSync(tx, payload, errMessage, token, fyCode);
  return errMessage;
}

export async function handleNetworkFailure(tx, payload, err, token, fyCode) {
  Logger.error(`❌ Network/timeout for ${tx.bill_no}:`, err.message);
  incrementSyncAttempts(tx.id, fyCode);
  await pushFailedSync(tx, payload, err.message, token, fyCode);
}
