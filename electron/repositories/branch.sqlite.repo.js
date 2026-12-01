import { db } from "../database/sqlite.js";

const TABLE_NAME = "branches";
const TEMP_TABLE_NAME = "branches_temp";

/* ======================================================
   CREATE TEMP TABLE (SQLite)
====================================================== */
export const createTempBranchTableSqlite = (sampleItem) => {
  try {
    if (!sampleItem) {
      throw new Error("Sample item is null or undefined");
    }
    const keys = Object.keys(sampleItem);

    // Map types based on sample data
    const columnDefs = keys
      .filter((key) => {
        const k = key.toLowerCase();
        return k !== "id" && k !== "sync_created_at";
      })
      .map((key) => {
        const col = key.replace(/[^a-zA-Z0-9_]/g, "");
        let type = "TEXT";
        if (typeof sampleItem[key] === "number") {
          type = Number.isInteger(sampleItem[key]) ? "INTEGER" : "REAL";
        }
        return `"${col}" ${type} NULL`;
      });

    // Ensure we start with a fresh temp table (Drop if exists)
    db.prepare(`DROP TABLE IF EXISTS ${TEMP_TABLE_NAME}`).run();

    const sql = `
      CREATE TABLE ${TEMP_TABLE_NAME} (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sync_created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        ${columnDefs.join(", ")}
      )
    `;
    db.prepare(sql).run();
  } catch (err) {
    console.error("❌ SQLite Create Branch Table Error:", err.message);
    throw err;
  }
};

/* ======================================================
   INSERT DATA (SQLite Transaction)
====================================================== */
export const insertBranchesBulkSqlite = (items) => {
  if (!items || items.length === 0) return;

  try {
    const keys = Object.keys(items[0]);
    const columns = keys
      .map((k) => `"${k.replace(/[^a-zA-Z0-9_]/g, "")}"`)
      .join(", ");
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
          if (typeof val === "object") return JSON.stringify(val);
          return val;
        });
        insertStmt.run(values);
      }
    });

    insertMany(items);
  } catch (err) {
    console.error("❌ SQLite Insert Branches Error:", err.message);
    throw err;
  }
};

/* ======================================================
   SWAP TABLES (SQLite Atomic Swap)
====================================================== */
export const swapBranchTablesSqlite = () => {
  try {
    const backup = `${TABLE_NAME}_old`;

    const swapTransaction = db.transaction(() => {
      // 1. Drop any existing backup table
      db.prepare(`DROP TABLE IF EXISTS ${backup}`).run();

      // 2. Rename current main table to backup (if it exists)
      const tableExists = db
        .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
        .get(TABLE_NAME);
      if (tableExists) {
        db.prepare(`ALTER TABLE ${TABLE_NAME} RENAME TO ${backup}`).run();
      }

      // 3. Rename temp table to main table
      db.prepare(
        `ALTER TABLE ${TEMP_TABLE_NAME} RENAME TO ${TABLE_NAME}`,
      ).run();

      // 4. Drop the backup table
      db.prepare(`DROP TABLE IF EXISTS ${backup}`).run();
    });

    swapTransaction();
  } catch (err) {
    console.error("❌ SQLite Swap Branches Error:", err.message);
    throw err;
  }
};

/* ======================================================
   GET DATA
====================================================== */
export const getBranchesSqlite = () => {
  try {
    const tableExists = db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
      .get(TABLE_NAME);
    if (!tableExists) return [];
    return db.prepare(`SELECT * FROM ${TABLE_NAME}`).all();
  } catch (err) {
    console.error("❌ SQLite Get Branches Error:", err.message);
    return [];
  }
};

/* ======================================================
   GET COUNT
====================================================== */
export const getBranchesCountSqlite = () => {
  try {
    const tableExists = db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
      .get(TABLE_NAME);
    if (!tableExists) return 0;
    const result = db
      .prepare(`SELECT COUNT(*) as count FROM ${TABLE_NAME}`)
      .get();
    return result ? result.count : 0;
  } catch (err) {
    console.error("❌ SQLite Get Branches Count Error:", err.message);
    return 0;
  }
};

export const getBranchByCodeSqlite = (branchCode) => {
  try {
    const tableExists = db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
      .get(TABLE_NAME);
    if (!tableExists) return null;

    const pragma = db.prepare(`PRAGMA table_info(${TABLE_NAME})`).all();
    const colNames = pragma.map((p) => p.name.toLowerCase());

    let colName = "branchcode";
    if (colNames.includes("branchcode")) {
      colName = pragma.find((p) => p.name.toLowerCase() === "branchcode").name;
    } else if (colNames.includes("branch_code")) {
      colName = pragma.find((p) => p.name.toLowerCase() === "branch_code").name;
    }

    return db
      .prepare(`SELECT * FROM ${TABLE_NAME} WHERE "${colName}" = ? LIMIT 1`)
      .get(branchCode);
  } catch (err) {
    console.error("❌ SQLite Get Branch by Code Error:", err.message);
    return null;
  }
};
