import { db } from "../database/sqlite.js";
import crypto from "crypto";

const TABLE_NAME = "cashier_otps";
const TEMP_TABLE_NAME = "cashier_otps_temp";

const hashOtp = (otp) => {
  if (!otp) return otp;
  return crypto.createHash("sha256").update(String(otp)).digest("hex");
};

// ======================================================
// INIT TABLE (Ensures it always exists even if empty)
// ======================================================
export const initOtpTableSqlite = () => {
  try {
    const knownKeys = [
      "id",
      "branch_code",
      "user_id",
      "otp",
      "otp_date",
      "month_year",
      "month",
      "year",
      "is_used",
      "used_at",
      "created_at",
    ];
    const columnDefs = knownKeys.map((key) => `"${key}" TEXT NULL`);

    db.prepare(
      `
      CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
        _local_id INTEGER PRIMARY KEY AUTOINCREMENT,
        ${columnDefs.join(", ")}
      )
    `,
    ).run();
  } catch (err) {
    console.error("❌ SQLite Init OTP Table Error:", err.message);
  }
};

// Auto-run on import to guarantee table existence
initOtpTableSqlite();

export const createTempOtpTableSqlite = (sampleItem) => {
  try {
    if (!sampleItem) throw new Error("Sample item is null");
    const keys = Object.keys(sampleItem);
    const columnDefs = keys.map((key) => `"${key}" TEXT NULL`);

    db.prepare(`DROP TABLE IF EXISTS ${TEMP_TABLE_NAME}`).run();
    const sql = `
      CREATE TABLE ${TEMP_TABLE_NAME} (
        _local_id INTEGER PRIMARY KEY AUTOINCREMENT,
        ${columnDefs.join(", ")}
      )
    `;
    db.prepare(sql).run();
  } catch (err) {
    console.error("❌ SQLite Create OTP Temp Table Error:", err.message);
    throw err;
  }
};

export const insertOtpsBulkSqlite = (items) => {
  if (!items || items.length === 0) return;
  try {
    const keys = Object.keys(items[0]);
    const columns = keys.map((k) => `"${k}"`).join(", ");
    const placeholders = keys.map(() => "?").join(", ");

    const insertStmt = db.prepare(
      `INSERT INTO ${TEMP_TABLE_NAME} (${columns}) VALUES (${placeholders})`,
    );

    const insertMany = db.transaction((rows) => {
      for (const row of rows) {
        const values = keys.map((key) => {
          let val = row[key];
          if (key === "otp" && val) {
            val = hashOtp(val);
          }
          return val === undefined || val === null ? null : String(val);
        });
        insertStmt.run(values);
      }
    });

    insertMany(items);
  } catch (err) {
    console.error("❌ SQLite Insert OTPs Error:", err.message);
    throw err;
  }
};

export const swapOtpTablesSqlite = () => {
  try {
    const backup = `${TABLE_NAME}_old`;

    const swapTransaction = db.transaction(() => {
      db.prepare(`DROP TABLE IF EXISTS ${backup}`).run();

      const tableExists = db
        .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
        .get(TABLE_NAME);
      if (tableExists) {
        db.prepare(`ALTER TABLE ${TABLE_NAME} RENAME TO ${backup}`).run();
      }

      db.prepare(
        `ALTER TABLE ${TEMP_TABLE_NAME} RENAME TO ${TABLE_NAME}`,
      ).run();
      db.prepare(`DROP TABLE IF EXISTS ${backup}`).run();
    });

    swapTransaction();
  } catch (err) {
    console.error("❌ SQLite Swap OTP Tables Error:", err.message);
    throw err;
  }
};

// ======================================================
// GET OTP COUNT
// ======================================================
export const getOtpCountSqlite = () => {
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
    console.error("❌ SQLite Get OTP Count Error:", err.message);
    return 0;
  }
};

// ======================================================
// OFFLINE OTP VERIFICATION
// ======================================================
export const verifyOfflineOtpSqlite = (branchCode, userId, otpValue) => {
  try {
    const tableExists = db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
      .get(TABLE_NAME);
    if (!tableExists) return false;

    const hashedOtpValue = hashOtp(otpValue);

    const row = db
      .prepare(
        `
      SELECT * FROM ${TABLE_NAME} 
      WHERE branch_code = ? AND user_id = ? AND otp = ? AND (is_used = '0' OR is_used = 0)
    `,
      )
      .get(String(branchCode), String(userId), hashedOtpValue);

    if (row) {
      db.prepare(
        `UPDATE ${TABLE_NAME} SET is_used = '1', used_at = datetime('now') WHERE _local_id = ?`,
      ).run(row._local_id);
      return true;
    }
    return false;
  } catch (err) {
    console.error("❌ SQLite Verify OTP Error:", err.message);
    return false;
  }
};

// ======================================================
// CHECK IF OTP WAS ALREADY USED TODAY
// ======================================================
export const checkOfflineOtpUsedTodaySqlite = (branchCode, userId) => {
  try {
    const tableExists = db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
      .get(TABLE_NAME);
    if (!tableExists) return false;

    const cleanBranch = String(branchCode || "").trim();
    const cleanUser = String(userId || "").trim();

    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    const todayStr = `${year}-${month}-${day}`;

    const row = db
      .prepare(
        `SELECT * FROM ${TABLE_NAME} WHERE branch_code = ? AND user_id = ? AND otp_date = ? AND (is_used = '1' OR is_used = 1)`,
      )
      .get(cleanBranch, cleanUser, todayStr);

    return !!row;
  } catch (err) {
    console.error("❌ SQLite Check OTP Used Error:", err.message);
    return false;
  }
};
