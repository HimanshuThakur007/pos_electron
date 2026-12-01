import {
  createTempStockTableSqlite,
  insertStockInHandDataSqlite,
  swapStockTablesSqlite,
  insertSyncLogSqlite,
  createStockIndexesSqlite,
  getLastSyncLogSqlite,
  clearSyncLogsSqlite,
} from "../repositories/stock.sqlite.repo.js";
import { db } from "../database/sqlite.js";
import {
  createTempItemsTableSqlite,
  insertItemsBulkSqlite,
  createItemsIndexesSqlite,
  swapItemsTablesSqlite,
  getItemCountSqlite,
} from "../repositories/item.sqlite.repo.js";
import {
  createTempSchemeTableSqlite,
  insertSchemesBulkSqlite,
  swapSchemeTablesSqlite,
} from "../repositories/scheme.sqlite.repo.js";
import {
  createTempBranchTableSqlite,
  insertBranchesBulkSqlite,
  swapBranchTablesSqlite,
} from "../repositories/branch.sqlite.repo.js";
import {
  createTempOtpTableSqlite,
  insertOtpsBulkSqlite,
  swapOtpTablesSqlite,
  getOtpCountSqlite,
} from "../repositories/otp.sqlite.repo.js";
import {
  createTempEdcTableSqlite,
  insertEdcBulkSqlite,
  swapEdcTablesSqlite,
  getEdcCountSqlite,
  upsertEdcConfigsSqlite,
} from "../repositories/edc.sqlite.repo.js";
import config from "../config.cjs";
import fs from "fs";
import path from "path";
import { app } from "electron";
import { getLoginSession } from "../repositories/session.sqlite.repo.js";

// Cache the license status to avoid repeated disk reads
let cachedLicenseStatus = null;

let activeItemsSyncPromise = null;

export function isAppLicensed() {
  if (cachedLicenseStatus !== null) return cachedLicenseStatus;
  try {
    // Use electron's userData path to reliably store/check the license file
    const userDataPath = app.getPath("userData");
    const licenseFile = path.join(userDataPath, "pos_license.key");
    cachedLicenseStatus = fs.existsSync(licenseFile);
    return cachedLicenseStatus;
  } catch (e) {
    return false;
  }
}

export function updateLicenseStatus(status) {
  cachedLicenseStatus = status;
}

import { isPreviousDayEndPendingSqlite } from "../repositories/terminal_session.sqlite.repo.js";

// const { API_BASE_URL2 } = config;

export async function syncStockData(branchCode, isManual = false) {
  if (!isAppLicensed()) {
    console.log("⚠️ Application not licensed. Skipping stock sync.");
    return { success: false, reason: "unlicensed" };
  }

  if (!branchCode) {
    // console.log("⚠️ No branch code provided. Skipping stock sync.");
    return { success: false, reason: "no_branch_code" };
  }

  if (isPreviousDayEndPendingSqlite(branchCode)) {
    console.log(
      `⚠️ Stock sync blocked: Previous day end is pending for branch ${branchCode}. Stock will sync after day end is completed.`,
    );
    return { success: false, reason: "previous_day_end_pending" };
  }

  const statusKey = `SUCCESS_STOCK_${branchCode}`;

  if (!isManual) {
    const lastLog = getLastSyncLogSqlite(statusKey);
    if (lastLog && lastLog.created_at) {
      const lastSyncDate = new Date(
        lastLog.created_at.replace(" ", "T") + "Z",
      ).toDateString();
      const today = new Date().toDateString();

      if (lastSyncDate === today) {
        console.log(
          `✅ Stock for branch ${branchCode} already synced today. Skipping auto-sync.`,
        );
        return;
      }
    }
  }

  console.log(`🔄 Starting Stock Sync (API)... [Manual: ${isManual}]`);

  // Clear the previous table data from wms_sync_logs before inserting the new sync log
  clearSyncLogsSqlite(true);

  try {
    // 1. Prepare Credentials
    const username = "mWms";
    const password = "wms@123";
    const credentials = Buffer.from(`${username}:${password}`).toString(
      "base64",
    );

    const payload = {
      // Branch_Codes: "",
      BranchShortNames: "",
      LogicUserCode: "",
      AddlItemCode: "",
      Godown_Name: "MAIN",
      RequestDate: "",
      Branch_Codes: branchCode,
    };
    // console.log("payload", payload);
    // 2. Fetch data from external API
    const response = await fetch("https://market99.app/wmsApp/GetStockInHand", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(
        `API request failed: ${response.status} ${response.statusText}`,
      );
    }

    const responseData = await response.json();

    const items = Array.isArray(responseData)
      ? responseData
      : responseData?.GetData || responseData?.Data || [];

    // console.log("📦 Stock Data JSON:", JSON.stringify(items, null, 2));

    if (!items || items.length === 0) {
      console.log("⚠️ No stock data found in API response.");
      insertSyncLogSqlite("SUCCESS", "No data found to sync.");
      return;
    }

    // 3. Write data to SQLite (Replica)
    createTempStockTableSqlite(items[0]);
    insertStockInHandDataSqlite(items);
    createStockIndexesSqlite();
    swapStockTablesSqlite();

    const msg = `Synced ${items.length} records successfully from API.`;
    console.log(`✅ ${msg}`);
    insertSyncLogSqlite(statusKey, msg);
  } catch (error) {
    console.error("❌ Sync Failed:", error.message);
    insertSyncLogSqlite("ERROR", error.message);
    throw error;
  }
}

// ===================================item-sync===========================================
export async function syncItemsData(isManual = false) {
  if (!isAppLicensed()) {
    console.log("⚠️ Application not licensed. Skipping items sync.");
    return { success: false, reason: "unlicensed" };
  }

  // Deduplicate concurrent sync calls - return existing active promise
  if (activeItemsSyncPromise) {
    console.log("⏳ Items sync already in progress. Awaiting ongoing sync...");
    return await activeItemsSyncPromise;
  }

  activeItemsSyncPromise = (async () => {
    const itemCount = getItemCountSqlite();

    if (!isManual) {
      if (itemCount === 0) {
        console.log(
          "⚠️ Items table is empty (0 records). Forcing sync on auto-sync/login.",
        );
      } else {
        const lastLog = getLastSyncLogSqlite("SUCCESS_ITEMS");
        if (lastLog && lastLog.created_at) {
          const lastSyncDate = new Date(
            lastLog.created_at.replace(" ", "T") + "Z",
          ).toDateString();
          const today = new Date().toDateString();

          if (lastSyncDate === today) {
            console.log("✅ Items already synced today. Skipping auto-sync.");
            return { success: true, skipped: true, totalSynced: itemCount };
          }
        }
      }
    }

    console.log(`🔄 Starting Items Sync (API)... [Manual: ${isManual}]`);

    try {
      const externalApiUrl = "https://market99.tech/api/item_master";

      createTempItemsTableSqlite();

      let totalSynced = 0;
      let hasMore = true;
      let lastId = 0;

      console.log(`🔄 Fetching items from API in batches...`);

      while (hasMore) {
        const payload = {
          access_key: "78f4d7d2-86b2-418e-b78c-482fadc4605e",
          item_code: "",
          last_id: lastId,
        };

        console.log(`🔄 Requesting batch with last_id: ${lastId}`);

        const response = await fetch(externalApiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error(
            `API request failed: ${response.status} ${response.statusText}`,
          );
        }

        const responseData = await response.json();

        // Determine if data is directly an array or inside a data property
        let itemsToSync = [];
        if (Array.isArray(responseData)) {
          itemsToSync = responseData;
        } else if (responseData && Array.isArray(responseData.data)) {
          itemsToSync = responseData.data;
        } else if (responseData && Array.isArray(responseData.items)) {
          itemsToSync = responseData.items;
        }

        console.log(
          `📦 Fetched Items Count from API: ${itemsToSync.length} (has_more: ${responseData.has_more})`,
        );

        if (!itemsToSync || itemsToSync.length === 0) {
          if (totalSynced === 0) {
            console.log("⚠️ No items found in API response.");
            insertSyncLogSqlite("ERROR_ITEMS", "No items found in API response.");
            return { success: false, reason: "no_data" };
          }
          break; // Stop loop if a batch returns empty
        }

        // Process in batches (Required to bypass SQLite query variable limits)
        const BATCH_SIZE = 2000;
        for (let i = 0; i < itemsToSync.length; i += BATCH_SIZE) {
          const batch = itemsToSync.slice(i, i + BATCH_SIZE);

          // Normalize item_code and filter invalid items
          const validBatch = batch
            .map((item) => {
              const code =
                item.itemCode ||
                item.item_code ||
                item.Item_Code ||
                item.ItemCode ||
                item.ITEM_CODE ||
                item["Item Code"];
              if (!code) return null;

              const taxRate = Number(
                item.taxRate ??
                  item.tax_rate ??
                  item.tax_percent ??
                  item.gst_percent ??
                  item.gst_rate ??
                  item.tax ??
                  item.gst ??
                  item.gstRate ??
                  0,
              );

              return { ...item, itemCode: code, taxRate };
            })
            .filter(Boolean);

          if (validBatch.length > 0) {
            insertItemsBulkSqlite(validBatch);
            totalSynced += validBatch.length;
          }
        }

        // Update pagination controls for the next request loop
        if (
          (responseData.has_more === true || responseData.has_more === "true") &&
          responseData.next_last_id !== null &&
          responseData.next_last_id !== undefined &&
          responseData.next_last_id !== lastId
        ) {
          hasMore = true;
          lastId = responseData.next_last_id;
        } else {
          hasMore = false;
        }
      }

      if (totalSynced > 0) {
        createItemsIndexesSqlite();
        swapItemsTablesSqlite();

        const msg = `Synced ${totalSynced} items successfully from API.`;
        console.log(`✅ ${msg}`);
        insertSyncLogSqlite("SUCCESS_ITEMS", msg);
        return { success: true, totalSynced };
      } else {
        insertSyncLogSqlite(
          "ERROR_ITEMS",
          "Zero items were saved to database.",
        );
        return { success: false, reason: "zero_items" };
      }
    } catch (error) {
      console.error("❌ Items Sync Failed:", error.message);
      insertSyncLogSqlite("ERROR_ITEMS", error.message);
      throw error;
    }
  })();

  try {
    return await activeItemsSyncPromise;
  } finally {
    activeItemsSyncPromise = null;
  }
}
// ==========================================scheme-sync==========================================
export async function syncSchemesData(isManual = false) {
  if (!isAppLicensed()) {
    console.log("⚠️ Application not licensed. Skipping schemes sync.");
    return { success: false, reason: "unlicensed" };
  }
  if (!isManual) {
    const lastLog = getLastSyncLogSqlite("SUCCESS_SCHEMES");
    if (lastLog && lastLog.created_at) {
      const lastSyncDate = new Date(
        lastLog.created_at.replace(" ", "T") + "Z",
      ).toDateString();
      const today = new Date().toDateString();

      if (lastSyncDate === today) {
        console.log("✅ Schemes already synced today. Skipping auto-sync.");
        return;
      }
    }
  }

  console.log(`🔄 Starting Schemes Sync (API)... [Manual: ${isManual}]`);

  let branchCode = "";
  try {
    const session = getLoginSession() || {};
    branchCode = session.branch_code || "";
  } catch (err) {
    console.warn(
      "Could not get branch code from session for schemes sync:",
      err.message,
    );
  }

  try {
    const externalApiUrl = "https://market99.tech/api/reg_offer";
    const payload = {
      access_key: "78f4d7d2-86b2-418e-b78c-482fadc4605e",
      branch_code: branchCode,
    };

    // Note: The native fetch API does not allow a body in a GET request.
    // We use POST here to safely pass the payload body, matching your other API endpoints.
    const response = await fetch(externalApiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(
        `API request failed: ${response.status} ${response.statusText}`,
      );
    }
    const responseData = await response.json();

    let items = [];
    if (Array.isArray(responseData)) {
      items = responseData;
    } else if (responseData && Array.isArray(responseData.data)) {
      items = responseData.data;
    } else if (responseData && Array.isArray(responseData.items)) {
      items = responseData.items;
    }

    // console.log("📦 Schemes Data JSON:", JSON.stringify(items, null, 2));

    if (!items || items.length === 0) {
      console.log("⚠️ No schemes data found in API response.");
      insertSyncLogSqlite("SUCCESS_SCHEMES", "No data found to sync.");
      return;
    }

    // Ensure branch_code exists on every item so it creates the column if missing from API
    const itemsWithBranch = items.map((item) => {
      if (!("branch_code" in item) && !("Branch_Code" in item)) {
        return { ...item, branch_code: branchCode };
      }
      return item;
    });

    createTempSchemeTableSqlite(itemsWithBranch[0]);
    insertSchemesBulkSqlite(itemsWithBranch);
    swapSchemeTablesSqlite();

    const msg = `Synced ${itemsWithBranch.length} schemes successfully from API.`;
    console.log(`✅ ${msg}`);
    insertSyncLogSqlite("SUCCESS_SCHEMES", msg);
    return { success: true, count: itemsWithBranch.length };
  } catch (error) {
    console.error("❌ Schemes Sync Failed:", error.message);
    insertSyncLogSqlite("ERROR_SCHEMES", error.message);
    throw error;
  }
}

// ===============================================branch-sync===============================================
export async function syncBranchesData(isManual = false) {
  if (!isAppLicensed()) {
    console.log("⚠️ Application not licensed. Skipping branches sync.");
    return { success: false, reason: "unlicensed" };
  }

  if (!isManual) {
    const lastLog = getLastSyncLogSqlite("SUCCESS_BRANCHES");
    if (lastLog && lastLog.created_at) {
      const lastSyncDate = new Date(
        lastLog.created_at.replace(" ", "T") + "Z",
      ).toDateString();
      const today = new Date().toDateString();

      if (lastSyncDate === today) {
        console.log("✅ Branches already synced today. Skipping auto-sync.");
        return;
      }
    }
  }

  console.log(`🔄 Starting Branches Sync (API)... [Manual: ${isManual}]`);

  try {
    const externalApiUrl = "https://www.market99.tech/api/branchmaster";
    const payload = {
      access_key: "8c2d7f49-3a1b-4e6c-b72a-5f1a9e2c4d8b",
      branch_code: "",
    };

    const response = await fetch(externalApiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(
        `API request failed: ${response.status} ${response.statusText}`,
      );
    }

    const responseData = await response.json();

    let items = [];
    if (Array.isArray(responseData)) {
      items = responseData;
    } else if (responseData && Array.isArray(responseData.data)) {
      items = responseData.data;
    } else if (responseData && Array.isArray(responseData.items)) {
      items = responseData.items;
    }

    // console.log("📦 Branches Data JSON:", JSON.stringify(items, null, 2));

    if (!items || items.length === 0) {
      console.log("⚠️ No branches data found in API response.");
      insertSyncLogSqlite("SUCCESS_BRANCHES", "No data found to sync.");
      return;
    }

    createTempBranchTableSqlite(items[0]);
    insertBranchesBulkSqlite(items);
    swapBranchTablesSqlite();

    const msg = `Synced ${items.length} branches successfully from API.`;
    console.log(`✅ ${msg}`);
    insertSyncLogSqlite("SUCCESS_BRANCHES", msg);
    return { success: true, count: items.length };
  } catch (error) {
    console.error("❌ Branches Sync Failed:", error.message);
    insertSyncLogSqlite("ERROR_BRANCHES", error.message);
    throw error;
  }
}

// ===============================================otp-sync================================================
export async function syncOtpData(isManual = false) {
  if (!isAppLicensed()) {
    console.log("⚠️ Application not licensed. Skipping OTP sync.");
    return { success: false, reason: "unlicensed" };
  }

  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth(); // 0-indexed
  const firstDayOfCurrentMonth = new Date(
    currentYear,
    currentMonth,
    1,
    0,
    0,
    0,
  );

  const otpCount = getOtpCountSqlite();

  if (!isManual) {
    if (otpCount === 0) {
      console.log("⚠️ OTP table is empty. Forcing auto-sync.");
    } else {
      const lastLog = getLastSyncLogSqlite("SUCCESS_OTP");
      let hasSyncedCurrentMonth = false;

      if (lastLog && lastLog.created_at) {
        const lastSyncDate = new Date(
          lastLog.created_at.replace(" ", "T") + "Z",
        );
        if (
          !isNaN(lastSyncDate.getTime()) &&
          lastSyncDate >= firstDayOfCurrentMonth
        ) {
          hasSyncedCurrentMonth = true;
        }
      }

      if (hasSyncedCurrentMonth) {
        console.log(
          "✅ OTPs already synced for current month. Skipping auto-sync until 1st of next month.",
        );
        return;
      } else {
        console.log(
          "🔄 OTPs not synced for current month yet. Proceeding with auto-sync retry.",
        );
      }
    }
  }

  console.log(`🔄 Starting OTP Sync (API)... [Manual: ${isManual}]`);

  let branchCode = "";
  let userId = "";
  try {
    const session = getLoginSession() || {};
    branchCode =
      session.branch_code ||
      session.branchCode ||
      session.userDetails?.branchCode ||
      session.userDetails?.branch_code ||
      session.user?.branch_code ||
      session.user?.branchCode ||
      "";
    userId =
      session.user_id ||
      session.userId ||
      session.cashier_id ||
      session.id ||
      session.userDetails?.userId ||
      session.userDetails?.user_id ||
      session.user?.id ||
      "";

    if (!branchCode || !userId) {
      try {
        const userRow = db
          .prepare(
            `SELECT login_payload FROM users_cache ORDER BY updated_at DESC LIMIT 1`,
          )
          .get();
        if (userRow && userRow.login_payload) {
          const payload = JSON.parse(userRow.login_payload);
          if (!branchCode) {
            branchCode =
              payload.branch_code ||
              payload.branchCode ||
              payload.userDetails?.branchCode ||
              payload.userDetails?.branch_code ||
              "";
          }
          if (!userId) {
            userId =
              payload.user_id ||
              payload.userId ||
              payload.id ||
              payload.cashier_id ||
              payload.userDetails?.userId ||
              payload.userDetails?.user_id ||
              "";
          }
        }
      } catch (e) {}
    }

    if (!branchCode) {
      try {
        const branchRow = db
          .prepare(`SELECT branch_code FROM branches LIMIT 1`)
          .get();
        if (branchRow && branchRow.branch_code) {
          branchCode = branchRow.branch_code;
        }
      } catch (e) {}
    }

    if (!branchCode || !userId) {
      try {
        const termRow = db
          .prepare(
            `SELECT branch_code, user_id FROM terminal_sessions ORDER BY id DESC LIMIT 1`,
          )
          .get();
        if (termRow) {
          if (!branchCode && termRow.branch_code)
            branchCode = termRow.branch_code;
          if (!userId && termRow.user_id) userId = termRow.user_id;
        }
      } catch (e) {}
    }
  } catch (err) {
    console.warn("Could not get session for OTP sync:", err.message);
  }

  if (!branchCode) {
    console.log(
      `⚠️ Missing branch_code. Skipping OTP sync until terminal is configured.`,
    );
    return;
  }

  try {
    const baseUrl = config.API_BASE_URL2 || "https://api.market99pos.com/api";
    let url = `${baseUrl}/cashier-otp/view-otps?branch_code=${encodeURIComponent(branchCode)}`;
    if (userId) {
      url += `&user_id=${encodeURIComponent(userId)}`;
    }
    console.log(`🔄 Fetching OTPs from API: ${url}`);
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(
        `API request failed: ${response.status} ${response.statusText}`,
      );
    }

    const responseData = await response.json();
    if (responseData && responseData.success === false) {
      throw new Error(responseData.message || "API returned success: false");
    }

    let items = [];
    if (Array.isArray(responseData)) {
      items = responseData;
    } else if (responseData && Array.isArray(responseData.data)) {
      items = responseData.data;
    } else if (responseData && Array.isArray(responseData.items)) {
      items = responseData.items;
    } else if (responseData && Array.isArray(responseData.otps)) {
      items = responseData.otps;
    }

    if (!items || items.length === 0) {
      console.log("⚠️ No OTP data found in API response.");
      insertSyncLogSqlite("SUCCESS_OTP", "No data found to sync.");
      return;
    }

    createTempOtpTableSqlite(items[0]);
    insertOtpsBulkSqlite(items);
    swapOtpTablesSqlite();

    const msg = `Synced ${items.length} OTPs successfully from API.`;
    console.log(`✅ ${msg}`);
    insertSyncLogSqlite("SUCCESS_OTP", msg);
    return { success: true, count: items.length };
  } catch (error) {
    console.error("❌ OTP Sync Failed:", error.message);
    insertSyncLogSqlite("ERROR_OTP", error.message);
    throw error;
  }
}

// ===============================================edc-sync================================================
export async function syncEdcData(branchCodeInput, isManual = false) {
  if (!isAppLicensed()) {
    console.log("⚠️ Application not licensed. Skipping EDC sync.");
    return { success: false, reason: "unlicensed" };
  }

  let branchCode = branchCodeInput || "";
  if (!branchCode) {
    try {
      const session = getLoginSession() || {};
      branchCode = session.branch_code || "";
    } catch (err) {
      console.warn(
        "Could not get branch code from session for EDC sync:",
        err.message,
      );
    }
  }

  if (!branchCode) {
    try {
      const termRow = db
        .prepare(
          `SELECT branch_code FROM terminal_sessions ORDER BY id DESC LIMIT 1`,
        )
        .get();
      if (termRow && termRow.branch_code) {
        branchCode = termRow.branch_code;
      }
    } catch (e) {}
  }

  if (!branchCode) {
    console.log("⚠️ Missing branch_code. Skipping EDC sync.");
    return { success: false, reason: "no_branch_code" };
  }

  const statusKey = `SUCCESS_EDC_${branchCode}`;

  if (!isManual) {
    const lastLog =
      getLastSyncLogSqlite(statusKey) || getLastSyncLogSqlite("SUCCESS_EDC");
    const edcCount = getEdcCountSqlite(branchCode);
    if (lastLog && lastLog.created_at && edcCount > 0) {
      const lastSyncDate = new Date(
        lastLog.created_at.replace(" ", "T") + "Z",
      ).toDateString();
      const today = new Date().toDateString();

      if (lastSyncDate === today) {
        console.log(
          `✅ EDC config for branch ${branchCode} already synced today. Skipping auto-sync.`,
        );
        return;
      }
    }
  }

  console.log(
    `🔄 Starting EDC Sync (API)... [Branch: ${branchCode}, Manual: ${isManual}]`,
  );

  try {
    const baseUrl = config.API_BASE_URL2 || "https://api.market99pos.com/api";
    const url = `${baseUrl}/pos/edc?branch_code=${encodeURIComponent(branchCode)}`;

    const session = getLoginSession() || {};
    const token = session.token || session.auth_token || "";

    const headers = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    console.log(
      `🔄 Fetching EDC config from API: ${url} (Auth token present: ${!!token})`,
    );

    const response = await fetch(url, {
      method: "GET",
      headers,
    });

    if (!response.ok) {
      throw new Error(
        `API request failed: ${response.status} ${response.statusText}`,
      );
    }

    const responseData = await response.json();

    let items = [];
    if (Array.isArray(responseData)) {
      items = responseData;
    } else if (responseData && Array.isArray(responseData.rows)) {
      items = responseData.rows;
    } else if (responseData && Array.isArray(responseData.data)) {
      items = responseData.data;
    } else if (responseData && Array.isArray(responseData.items)) {
      items = responseData.items;
    }

    if (!items || items.length === 0) {
      console.log("⚠️ No EDC configuration data found in API response.");
      insertSyncLogSqlite("SUCCESS_EDC", "No EDC configuration found.");
      return;
    }

    upsertEdcConfigsSqlite(items);

    const msg = `Synced ${items.length} EDC configuration(s) successfully from API.`;
    console.log(`✅ ${msg}`);
    insertSyncLogSqlite(statusKey, msg);
    insertSyncLogSqlite("SUCCESS_EDC", msg);
    return { success: true, count: items.length };
  } catch (error) {
    console.error("❌ EDC Sync Failed:", error.message);
    insertSyncLogSqlite("ERROR_EDC", error.message);
    throw error;
  }
}
