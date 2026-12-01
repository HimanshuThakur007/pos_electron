import { db } from "../database/sqlite.js";

const TABLE_NAME = "edc_config";
const TEMP_TABLE_NAME = "edc_config_temp";

/* ======================================================
   INIT TABLE (Ensures main table exists on startup)
====================================================== */
export const initEdcTableSqlite = () => {
  try {
    const knownKeys = [
      "id",
      "branch_code",
      "terminal_code",
      "provider",
      "terminal_name",
      "tid",
      "mid",
      "merchant_key",
      "vpa",
      "is_active",
      "created_by",
      "updated_by",
      "created_at",
      "updated_at",
      "paytm_base_url",
      "ecr_channel_id",
      "ecr_app_version",
    ];

    const columnDefs = knownKeys.map((key) => {
      let type = "TEXT";
      if (key === "id" || key === "is_active") type = "INTEGER";
      return `"${key}" ${type} NULL`;
    });

    db.prepare(`
      CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
        _local_id INTEGER PRIMARY KEY AUTOINCREMENT,
        sync_created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        ${columnDefs.join(", ")}
      )
    `).run();
  } catch (err) {
    console.error("❌ SQLite Init EDC Table Error:", err.message);
  }
};

/* ======================================================
   UPSERT EDC CONFIGS (IN-PLACE, NO DROPPING/RESETS)
====================================================== */
export const upsertEdcConfigsSqlite = (items) => {
  if (!items || !Array.isArray(items) || items.length === 0) return;

  try {
    initEdcTableSqlite();

    const insertOrUpdateTx = db.transaction((rows) => {
      for (const item of rows) {
        if (!item) continue;
        const tid = item.tid ? String(item.tid).trim() : null;
        const mid = item.mid ? String(item.mid).trim() : null;
        const termCode = (item.terminal_code || item.terminal_name || "").toString().trim();
        const branchCode = item.branch_code ? String(item.branch_code).trim() : null;
        const itemId = item.id !== undefined && item.id !== null ? item.id : null;

        // Check if matching row exists by item.id, (terminal_code AND branch_code), or terminal_code
        let existing = null;
        if (itemId) {
          existing = db.prepare(`SELECT _local_id FROM ${TABLE_NAME} WHERE id = ? LIMIT 1`).get(itemId);
        }
        if (!existing && termCode && branchCode) {
          existing = db
            .prepare(`SELECT _local_id FROM ${TABLE_NAME} WHERE terminal_code = ? AND CAST(branch_code AS TEXT) = ? LIMIT 1`)
            .get(termCode, branchCode);
        }
        if (!existing && termCode) {
          existing = db
            .prepare(`SELECT _local_id FROM ${TABLE_NAME} WHERE terminal_code = ? OR terminal_name = ? LIMIT 1`)
            .get(termCode, termCode);
        }

        if (existing) {
          // UPDATE existing row
          const updateStmt = db.prepare(`
            UPDATE ${TABLE_NAME}
            SET id = COALESCE(?, id),
                branch_code = COALESCE(?, branch_code),
                terminal_code = COALESCE(?, terminal_code),
                terminal_name = COALESCE(?, terminal_name),
                provider = COALESCE(?, provider),
                tid = COALESCE(?, tid),
                mid = COALESCE(?, mid),
                merchant_key = COALESCE(?, merchant_key),
                vpa = COALESCE(?, vpa),
                is_active = COALESCE(?, is_active),
                paytm_base_url = COALESCE(?, paytm_base_url),
                ecr_channel_id = COALESCE(?, ecr_channel_id),
                ecr_app_version = COALESCE(?, ecr_app_version),
                updated_at = CURRENT_TIMESTAMP
            WHERE _local_id = ?
          `);
          updateStmt.run(
            itemId,
            branchCode,
            termCode || null,
            item.terminal_name || termCode || null,
            item.provider || null,
            tid,
            mid,
            item.merchant_key || null,
            item.vpa || null,
            item.is_active !== undefined ? (item.is_active ? 1 : 0) : 1,
            item.paytm_base_url || null,
            item.ecr_channel_id || null,
            item.ecr_app_version || null,
            existing._local_id
          );
        } else {
          // INSERT new row
          const insertStmt = db.prepare(`
            INSERT INTO ${TABLE_NAME} (
              id, branch_code, terminal_code, terminal_name, provider, tid, mid, merchant_key, vpa, is_active, paytm_base_url, ecr_channel_id, ecr_app_version
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `);
          insertStmt.run(
            itemId,
            branchCode,
            termCode || "A",
            item.terminal_name || termCode || "A",
            item.provider || "Paytm",
            tid || "70002260",
            mid || "CHOKHI90498215305153",
            item.merchant_key || null,
            item.vpa || null,
            item.is_active !== undefined ? (item.is_active ? 1 : 0) : 1,
            item.paytm_base_url || null,
            item.ecr_channel_id || null,
            item.ecr_app_version || null
          );
        }
      }
    });

    insertOrUpdateTx(items);
    console.log(`✅ Upserted ${items.length} EDC config(s) into database.`);
  } catch (err) {
    console.error("❌ SQLite Upsert EDC Error:", err.message);
  }
};

// Auto-initialize table schema on import
initEdcTableSqlite();

/* ======================================================
   CREATE TEMP TABLE
====================================================== */
export const createTempEdcTableSqlite = (sampleItem) => {
  try {
    const keys = sampleItem ? Object.keys(sampleItem) : [];
    const knownKeys = [
      "id",
      "branch_code",
      "terminal_code",
      "provider",
      "terminal_name",
      "tid",
      "mid",
      "merchant_key",
      "vpa",
      "is_active",
      "created_by",
      "updated_by",
      "created_at",
      "updated_at",
      "paytm_base_url",
      "ecr_channel_id",
      "ecr_app_version",
    ];

    const allKeys = Array.from(new Set([...knownKeys, ...keys]));

    const columnDefs = allKeys
      .filter((k) => k !== "_local_id" && k !== "sync_created_at")
      .map((key) => {
        const col = key.replace(/[^a-zA-Z0-9_]/g, "");
        let type = "TEXT";
        if (sampleItem && typeof sampleItem[key] === "number") {
          type = Number.isInteger(sampleItem[key]) ? "INTEGER" : "REAL";
        } else if (key === "is_active" || key === "id") {
          type = "INTEGER";
        }
        return `"${col}" ${type} NULL`;
      });

    db.prepare(`DROP TABLE IF EXISTS ${TEMP_TABLE_NAME}`).run();

    const sql = `
      CREATE TABLE ${TEMP_TABLE_NAME} (
        _local_id INTEGER PRIMARY KEY AUTOINCREMENT,
        sync_created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        ${columnDefs.join(", ")}
      )
    `;
    db.prepare(sql).run();
  } catch (err) {
    console.error("❌ SQLite Create EDC Temp Table Error:", err.message);
    throw err;
  }
};

/* ======================================================
   INSERT BULK EDC DATA
====================================================== */
export const insertEdcBulkSqlite = (items) => {
  if (!items || items.length === 0) return;

  try {
    const tableExists = db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
      .get(TEMP_TABLE_NAME);
    if (!tableExists) {
      console.warn(`⚠️ Table ${TEMP_TABLE_NAME} does not exist. Creating temporary EDC table...`);
      createTempEdcTableSqlite(items[0]);
    }

    const keys = Object.keys(items[0]);
    const columns = keys.map((k) => `"${k.replace(/[^a-zA-Z0-9_]/g, "")}"`).join(", ");
    const placeholders = keys.map(() => "?").join(", ");

    const insertStmt = db.prepare(`
      INSERT INTO ${TEMP_TABLE_NAME} (${columns}) VALUES (${placeholders})
    `);

    const insertMany = db.transaction((rows) => {
      for (const row of rows) {
        const values = keys.map((key) => {
          let val = row[key];
          if (val === undefined || val === null) return null;
          if (typeof val === "boolean") return val ? 1 : 0;
          if (typeof val === "object" && !(val instanceof Date)) return JSON.stringify(val);
          return val;
        });
        insertStmt.run(values);
      }
    });

    insertMany(items);
  } catch (err) {
    console.error("❌ SQLite Insert EDC Error:", err.message);
    throw err;
  }
};

/* ======================================================
   SWAP EDC TABLES
====================================================== */
export const swapEdcTablesSqlite = () => {
  try {
    const tableExists = db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
      .get(TEMP_TABLE_NAME);
    if (!tableExists) {
      console.warn(`⚠️ Cannot swap tables: ${TEMP_TABLE_NAME} does not exist.`);
      return;
    }

    const backup = `${TABLE_NAME}_old`;

    const swapTransaction = db.transaction(() => {
      db.prepare(`DROP TABLE IF EXISTS ${backup}`).run();

      const mainTableExists = db
        .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
        .get(TABLE_NAME);
      if (mainTableExists) {
        db.prepare(`ALTER TABLE ${TABLE_NAME} RENAME TO ${backup}`).run();
      }

      db.prepare(`ALTER TABLE ${TEMP_TABLE_NAME} RENAME TO ${TABLE_NAME}`).run();
      db.prepare(`DROP TABLE IF EXISTS ${backup}`).run();
    });

    swapTransaction();
  } catch (err) {
    console.error("❌ SQLite Swap EDC Tables Error:", err.message);
    throw err;
  }
};

/* ======================================================
   GET EDC CONFIG
====================================================== */
export const getEdcConfigSqlite = (branchCode, terminalCode) => {
  try {
    const tableExists = db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
      .get(TABLE_NAME);
    if (!tableExists) return null;

    if (branchCode && terminalCode) {
      const match = db
        .prepare(
          `SELECT * FROM ${TABLE_NAME} WHERE CAST(branch_code AS TEXT) = ? AND (terminal_code = ? OR terminal_name = ?) LIMIT 1`
        )
        .get(String(branchCode), String(terminalCode), String(terminalCode));
      if (match) return match;
    }

    if (branchCode) {
      const matchBranch = db
        .prepare(`SELECT * FROM ${TABLE_NAME} WHERE CAST(branch_code AS TEXT) = ? LIMIT 1`)
        .get(String(branchCode));
      if (matchBranch) return matchBranch;
    }

    return db.prepare(`SELECT * FROM ${TABLE_NAME} LIMIT 1`).get() || null;
  } catch (err) {
    console.error("❌ SQLite Get EDC Config Error:", err.message);
    return null;
  }
};

/* ======================================================
   GET ALL EDC CONFIGS
====================================================== */
export const getAllEdcConfigsSqlite = () => {
  try {
    const tableExists = db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
      .get(TABLE_NAME);
    if (!tableExists) return [];

    return db.prepare(`SELECT * FROM ${TABLE_NAME}`).all();
  } catch (err) {
    console.error("❌ SQLite Get All EDC Configs Error:", err.message);
    return [];
  }
};

/* ======================================================
   GET EDC COUNT
====================================================== */
export const getEdcCountSqlite = (branchCode) => {
  try {
    const tableExists = db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
      .get(TABLE_NAME);
    if (!tableExists) return 0;

    if (branchCode) {
      const res = db
        .prepare(`SELECT COUNT(*) as count FROM ${TABLE_NAME} WHERE CAST(branch_code AS TEXT) = ?`)
        .get(String(branchCode));
      return res ? res.count : 0;
    }

    const res = db.prepare(`SELECT COUNT(*) as count FROM ${TABLE_NAME}`).get();
    return res ? res.count : 0;
  } catch (err) {
    console.error("❌ SQLite Get EDC Count Error:", err.message);
    return 0;
  }
};
