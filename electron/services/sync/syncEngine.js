import pLimit from "p-limit";
import {
  getPendingTransactions,
  markTransactionSynced,
  incrementSyncAttempts,
  getTransactionsSqlite,
  lockTransactionsSqlite,
  resetStuckTransactionsSqlite,
  getPendingQueueCount,
  unlockTransactionsSqlite,
} from "../../repositories/transaction.sqlite.repo.js";
import { setSessionValue, getSessionValue } from "../../repositories/session.sqlite.repo.js";
import { isServerOnline } from "../../utils/network.js";
import {
  SYNC_INTERVAL_MS,
  IDLE_INTERVAL_MS,
  BUSY_INTERVAL_MS,
  STARTUP_JITTER_MS,
  SCHEDULE_JITTER_MS,
  TRIGGER_COOLDOWN_MS,
  BATCH_SIZE,
  MAX_RETRY_ATTEMPTS,
  CONCURRENCY_LIMIT,
  ONLINE_CHECK_TIMEOUT_MS,
  CIRCUIT_BREAKER_PAUSE_MS,
  CIRCUIT_BREAKER_RECHECK_MS,
  CRITICAL_FAILURE_THRESHOLD,
  CONSECUTIVE_FAILURES_TO_TRIP,
  BACKOFF_SERVER_ERROR_FACTOR,
  BACKOFF_TIMEOUT_FACTOR,
  BACKOFF_OTHER_FACTOR,
  BACKOFF_MAX_SERVER_MS,
  BACKOFF_MAX_TIMEOUT_MS,
  BACKOFF_MAX_OTHER_MS,
  BACKOFF_RESET_MS,
  PUSH_API_URL,
  Logger,
} from "./syncConfig.js";
import { jitter, getAuthToken, sendStatusToRenderer, sleep } from "./syncUtils.js";
import { formatTransactionPayload } from "./syncPayloadFormatter.js";
import { postJSON, handleHttpFailure, handleNetworkFailure } from "./syncNetwork.js";

// State
let isSyncing = false;
let syncTimer = null;
let triggerSyncTimer = null;
let backoffDelay = BACKOFF_RESET_MS;
let registeredFyCode = null;
let lastSyncTime = 0;
let consecutiveFailures = 0;

const circuitBreakers = new Map();

let syncMetrics = {
  totalBatches: 0,
  totalSynced: 0,
  totalErrors: 0,
  avgSyncTimeMs: 0,
};

function scheduleNextSync(baseDelay) {
  if (syncTimer) clearTimeout(syncTimer);
  const delay = baseDelay + jitter(SCHEDULE_JITTER_MS);
  Logger.debug(`⏳ Next sync in ${(delay / 1000).toFixed(1)}s`);
  syncTimer = setTimeout(runSync, delay);
}

export async function runSync() {
  const breakerUntil = circuitBreakers.get(PUSH_API_URL) || 0;
  if (Date.now() < breakerUntil) {
    Logger.warn(
      `🛑 Circuit breaker active until ${new Date(breakerUntil).toLocaleTimeString()} — skipping`,
    );
    scheduleNextSync(CIRCUIT_BREAKER_RECHECK_MS);
    return;
  }

  if (isSyncing) {
    Logger.debug("⏭️  Sync already in progress — skipping");
    return;
  }

  const activeFyCode = registeredFyCode;
  if (!activeFyCode) {
    Logger.warn("⚠️  runSync called before FY code was registered");
    return;
  }

  if (!(await isServerOnline(ONLINE_CHECK_TIMEOUT_MS))) {
    Logger.debug("🌐 Offline — skipping sync");
    scheduleNextSync(SYNC_INTERVAL_MS);
    return;
  }

  const allPending = getPendingTransactions(BATCH_SIZE, activeFyCode);
  const pending = allPending.filter(
    (tx) => tx.sync_attempts < MAX_RETRY_ATTEMPTS,
  );

  if (!pending.length) {
    sendStatusToRenderer("idle");
    scheduleNextSync(IDLE_INTERVAL_MS);
    return;
  }

  lockTransactionsSqlite(
    pending.map((tx) => tx.id),
    activeFyCode,
  );

  isSyncing = true;
  sendStatusToRenderer("syncing");

  let syncResults = null;
  let hasSuccess = false;

  try {
    Logger.info(
      `🔄 Syncing ${pending.length} transactions (FY ${activeFyCode})`,
    );

    const token = getAuthToken();
    if (!token) {
      Logger.warn("⚠️ No auth token — skipping. Retry in 5 min.");
      unlockTransactionsSqlite(
        pending.map((tx) => tx.id),
        activeFyCode,
      );
      isSyncing = false;
      scheduleNextSync(5 * 60_000);
      return;
    }

    const limit = pLimit(CONCURRENCY_LIMIT);
    const batchStartTime = Date.now();

    syncResults = await Promise.allSettled(
      pending.map((tx, idx) =>
        limit(async () => {
          if (idx > 0) {
            await sleep(300);
          }
          const payload = formatTransactionPayload(tx, activeFyCode);
          console.log(
            "PUSH_API_URL request body:",
            JSON.stringify(payload, null, 2),
          );
          Logger.debug(
            `📤 Pushing ${tx.bill_no} (items: ${payload.cart.length}, ₹${payload.summary.total})`,
          );
          try {
            const { ok, status, body } = await postJSON(
              PUSH_API_URL,
              payload,
              token,
            );
            if (ok) {
              Logger.debug(`✅ Synced ${tx.bill_no}:`, body);
              markTransactionSynced(tx.id, activeFyCode);
              return { type: "success" };
            } else {
              await handleHttpFailure(
                tx,
                payload,
                status,
                body,
                token,
                activeFyCode,
              );
              return { type: "http", status };
            }
          } catch (err) {
            await handleNetworkFailure(tx, payload, err, token, activeFyCode);
            return { type: "network" };
          }
        }),
      ),
    );

    const successCount = syncResults.filter(
      (r) => r.status === "fulfilled" && r.value?.type === "success",
    ).length;
    const serverErrorCount = syncResults.filter(
      (r) =>
        r.status === "fulfilled" &&
        r.value?.type === "http" &&
        r.value.status >= 500,
    ).length;
    const timeoutCount = syncResults.filter(
      (r) => r.status === "fulfilled" && r.value?.type === "network",
    ).length;

    hasSuccess = successCount > 0;

    const batchDuration = Date.now() - batchStartTime;
    syncMetrics.totalBatches++;
    syncMetrics.totalSynced += successCount;
    syncMetrics.totalErrors += pending.length - successCount;
    syncMetrics.avgSyncTimeMs = Math.round(
      (syncMetrics.avgSyncTimeMs * (syncMetrics.totalBatches - 1) +
        batchDuration) /
        syncMetrics.totalBatches,
    );
    if (successCount > 0) lastSyncTime = Date.now();

    Logger.info(
      `📊 Sync — ✅ ${successCount}/${pending.length} | 🕐 ${syncMetrics.avgSyncTimeMs}ms avg`,
    );
    setSessionValue("sync_metrics", JSON.stringify(syncMetrics));
    sendStatusToRenderer("synced", syncMetrics);

    const criticalFailureRate =
      (serverErrorCount + timeoutCount) / pending.length;

    if (criticalFailureRate > CRITICAL_FAILURE_THRESHOLD) {
      consecutiveFailures++;

      if (consecutiveFailures >= CONSECUTIVE_FAILURES_TO_TRIP) {
        const resumeAt = Date.now() + CIRCUIT_BREAKER_PAUSE_MS;
        circuitBreakers.set(PUSH_API_URL, resumeAt);
        Logger.warn(
          `🛑 Circuit breaker tripped (${(criticalFailureRate * 100).toFixed(0)}% failures). ` +
            `Pausing until ${new Date(resumeAt).toLocaleTimeString()}`,
        );
        consecutiveFailures = 0;
        backoffDelay = BACKOFF_RESET_MS;
      } else if (serverErrorCount > 0) {
        backoffDelay = Math.min(
          backoffDelay * BACKOFF_SERVER_ERROR_FACTOR,
          BACKOFF_MAX_SERVER_MS,
        );
        Logger.warn(
          `⚠️ Server errors detected — backoff now ${backoffDelay / 1000}s`,
        );
      } else if (timeoutCount > 0) {
        backoffDelay = Math.min(
          backoffDelay * BACKOFF_TIMEOUT_FACTOR,
          BACKOFF_MAX_TIMEOUT_MS,
        );
        Logger.warn(
          `⚠️ Timeouts detected — backoff now ${backoffDelay / 1000}s`,
        );
      } else {
        backoffDelay = Math.min(
          backoffDelay * BACKOFF_OTHER_FACTOR,
          BACKOFF_MAX_OTHER_MS,
        );
      }
    } else {
      consecutiveFailures = 0;
      if (successCount === pending.length) backoffDelay = BACKOFF_RESET_MS;
    }

    if (pending.length === BATCH_SIZE && hasSuccess) {
      isSyncing = false;
      syncTimer = null;
      scheduleNextSync(BUSY_INTERVAL_MS);
      return;
    }
  } catch (err) {
    Logger.error("❌ Unexpected sync failure:", err.message);
    for (const tx of pending) {
      if ((tx.sync_attempts ?? 0) < MAX_RETRY_ATTEMPTS) {
        incrementSyncAttempts(tx.id, activeFyCode);
      }
    }
    sendStatusToRenderer("error");
    consecutiveFailures++;
    backoffDelay = Math.min(
      backoffDelay * BACKOFF_OTHER_FACTOR,
      BACKOFF_MAX_SERVER_MS,
    );
  } finally {
    const idsToUnlock = pending
      .filter((tx, i) => {
        const res = syncResults?.[i];
        return (
          !res ||
          res.status === "rejected" ||
          (res.value?.type === "network" &&
            (tx.sync_attempts ?? 0) < MAX_RETRY_ATTEMPTS)
        );
      })
      .map((tx) => tx.id);

    if (idsToUnlock.length > 0) {
      unlockTransactionsSqlite(idsToUnlock, activeFyCode);
    }

    isSyncing = false;
    scheduleNextSync(
      backoffDelay > BACKOFF_RESET_MS ? backoffDelay : SYNC_INTERVAL_MS,
    );
  }
}

export function startBackgroundSync(fy_code) {
  if (!fy_code) {
    Logger.error("❌ startBackgroundSync called without a fy_code");
    return;
  }

  registeredFyCode = fy_code;
  Logger.info(`🚀 Background sync registered for FY: ${registeredFyCode}`);

  try {
    const saved = getSessionValue("sync_metrics");
    if (saved) {
      Object.assign(syncMetrics, JSON.parse(saved));
      Logger.info("📊 Loaded persisted sync metrics");
    }
  } catch (err) {
    Logger.warn("⚠️ Could not load persisted sync metrics:", err.message);
  }

  resetStuckTransactionsSqlite(registeredFyCode);
  Logger.info("🧹 Cleared stuck transactions (crash recovery)");

  const startupDelay = jitter(STARTUP_JITTER_MS);
  Logger.info(
    `⏳ First sync in ${(startupDelay / 1000).toFixed(1)}s (startup jitter)`,
  );
  setTimeout(runSync, startupDelay);
}

export async function triggerSync(fy_code) {
  if (fy_code) registeredFyCode = fy_code;

  if (isSyncing) {
    sendStatusToRenderer("syncing");
    Logger.debug("⏭️  triggerSync — sync in progress, skipping");
    return;
  }

  if (!(await isServerOnline(ONLINE_CHECK_TIMEOUT_MS))) return;

  const pendingCount = getPendingQueueCount(registeredFyCode);
  if (pendingCount === 0) {
    sendStatusToRenderer("synced");
    return;
  }

  sendStatusToRenderer("syncing");

  const isLastBills = pendingCount < 3;

  if (!isLastBills) {
    const timeSinceLastSync = Date.now() - lastSyncTime;
    if (timeSinceLastSync < TRIGGER_COOLDOWN_MS) {
      Logger.debug(
        `⏭️  triggerSync — cooldown active (${((TRIGGER_COOLDOWN_MS - timeSinceLastSync) / 1000).toFixed(1)}s left)`,
      );
      return;
    }
  }

  if (triggerSyncTimer) clearTimeout(triggerSyncTimer);

  const delayMs = isLastBills ? 500 : 1500;

  Logger.debug(
    `⏳ triggerSync in ${(delayMs / 1000).toFixed(1)}s ` +
      `(pending: ${pendingCount}, lastBills: ${isLastBills})`,
  );

  triggerSyncTimer = setTimeout(() => {
    triggerSyncTimer = null;
    runSync();
  }, delayMs);
}

export async function syncSpecificTransaction(bill_no, fy_code) {
  const activeFyCode = fy_code ?? registeredFyCode;
  if (!activeFyCode) throw new Error("No FY code available for manual sync");

  Logger.info(`🚀 Manual sync for bill: ${bill_no} (FY ${activeFyCode})`);

  const transactions = getTransactionsSqlite({
    bill_no,
    fy_code: activeFyCode,
  });
  if (!transactions?.length)
    throw new Error(`Transaction not found: ${bill_no}`);

  const tx = transactions[0];

  if (tx.sync_status === 2)
    throw new Error(
      "Transaction is currently syncing in the background — please wait.",
    );
  if (tx.sync_status === 1) {
    Logger.info(`ℹ️  ${bill_no} is already synced`);
    return { status: "success" };
  }

  lockTransactionsSqlite([tx.id], activeFyCode);

  const token = getAuthToken();
  const payload = formatTransactionPayload(tx, activeFyCode);

  console.log("PUSH_API_URL request body:", JSON.stringify(payload, null, 2));
  Logger.debug(
    `📤 Manual sync payload for ${tx.bill_no} (items: ${payload.cart.length}, ₹${payload.summary.total})`,
  );

  try {
    const { ok, status, body } = await postJSON(PUSH_API_URL, payload, token);
    if (!ok) {
      const errMessage = await handleHttpFailure(
        tx,
        payload,
        status,
        body,
        token,
        activeFyCode,
      );
      throw new Error(errMessage);
    }
    Logger.info(`✅ Manual sync result for ${bill_no}:`, body);
    markTransactionSynced(tx.id, activeFyCode);
    return { status: "success" };
  } catch (err) {
    if (!err.message.startsWith("HTTP ")) {
      await handleNetworkFailure(tx, payload, err, token, activeFyCode);
    }
    throw err;
  }
}
