import { getHourlySalesSummarySqlite } from "../repositories/transaction.sqlite.repo.js";
import { getLoginSession } from "../repositories/session.sqlite.repo.js";
import config from "../config.cjs";
import { isServerOnline } from "../utils/network.js";

const { API_BASE_URL2 } = config;
const HOURLY_SUMMARY_API_URL = `${API_BASE_URL2}/sales/hourly-summary`;

let syncTimer = null;
let isSyncing = false;
let registeredFyCode = null;
let lastPostedHourKey = null; // Prevent duplicate posts within same hour

/**
 * Starts the hourly sales summary background sync service.
 * Automatically posts current date hourly sales report every hour between 10 AM and 12 PM (Midnight).
 * @param {string} fy_code
 */
export function startHourlySummarySync(fy_code) {
  if (fy_code) registeredFyCode = fy_code;
  console.log(
    "🚀 Hourly Sales Summary Sync Service Started for FY:",
    registeredFyCode,
  );

  // Trigger initial check
  runHourlySummarySync();

  // Periodically check every 2 minutes for hour transitions
  if (!syncTimer) {
    syncTimer = setInterval(
      () => {
        runHourlySummarySync();
      },
      2 * 60 * 1000,
    );
  }
}

/**
 * Manually trigger or force retry hourly summary push.
 */
export async function triggerHourlySummarySync(
  fy_code,
  customDateStr,
  customHour,
) {
  if (fy_code) registeredFyCode = fy_code;
  return await postHourlySummary(customDateStr, customHour);
}

/**
 * Verifies operation and posts hourly report.
 */
async function runHourlySummarySync() {
  if (isSyncing) return;

  const now = new Date();
  const currentHour = now.getHours();

  const dateStr = now.toISOString().slice(0, 10);
  const hourKey = `${dateStr} ${currentHour}`;

  if (lastPostedHourKey === hourKey) {
    return; // Already sent for this hour
  }

  await postHourlySummary(dateStr, currentHour);
}

/**
 * Generates and posts the hourly sales summary array to central API.
 */
async function postHourlySummary(targetDateStr, targetHour) {
  const session = getLoginSession() || {};
  const fy_code = registeredFyCode || session.fy_code || session.fin_year;
  const token = session.token || session.auth_token || "";

  if (!fy_code) {
    console.warn("⚠️ No FY code found for Hourly Summary Sync.");
    return { success: false, reason: "No FY Code" };
  }

  if (!(await isServerOnline(3000))) {
    console.log("🌐 Server offline — skipping hourly summary sync.");
    return { success: false, reason: "Offline" };
  }

  isSyncing = true;

  try {
    const now = new Date();
    const dateStr = targetDateStr || now.toISOString().slice(0, 10);
    const hourNum =
      targetHour !== undefined && targetHour !== null
        ? targetHour
        : now.getHours();

    let summaryRecords = getHourlySalesSummarySqlite(fy_code, dateStr, hourNum);

    // If no transactions/data exist for this hour, do NOT hit the API
    if (
      !summaryRecords ||
      summaryRecords.length === 0 ||
      summaryRecords.every((r) => Number(r.bill_count || 0) === 0)
    ) {
      console.log(
        `ℹ️ No sales data found for ${dateStr} ${hourNum}:00:00 — skipping API call.`,
      );
      isSyncing = false;
      return { success: false, reason: "No sales data available" };
    }

    console.log(
      `📤 Pushing Hourly Sales Summary for ${dateStr} ${hourNum}:00:00:`,
      summaryRecords,
    );

    console.log(
      `📡 Calling Hourly Summary API Endpoint: ${HOURLY_SUMMARY_API_URL}`,
    );

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(HOURLY_SUMMARY_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(summaryRecords),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (response.ok) {
      const result = await response.json();
      console.log("✅ Hourly Summary API Success:", result);
      lastPostedHourKey = `${dateStr} ${hourNum}`;
      isSyncing = false;
      return { success: true, data: result, payload: summaryRecords };
    } else {
      const errText = await response.text();
      console.error(
        `❌ Hourly Summary API error (${response.status}):`,
        errText,
      );
      isSyncing = false;
      return { success: false, status: response.status, error: errText };
    }
  } catch (err) {
    console.error("❌ Hourly Summary Sync Exception:", err.message);
    isSyncing = false;
    return { success: false, error: err.message };
  }
}
