import { db } from "../database/sqlite.js";

const TABLE_NAME = "app_settings";

export const initSettingsTable = () => {
  try {
    db.prepare(
      `
      CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
        key TEXT PRIMARY KEY,
        value TEXT
      )
    `,
    ).run();
  } catch (err) {
    console.error("❌ Init Settings Table Error:", err.message);
  }
};

export const setAppSettingSqlite = (key, value) => {
  try {
    initSettingsTable();
    db.prepare(
      `INSERT OR REPLACE INTO ${TABLE_NAME} (key, value) VALUES (?, ?)`,
    ).run(key, String(value));
    return true;
  } catch (err) {
    console.error(`❌ Set Setting Error (${key}):`, err.message);
    return false;
  }
};

export const getAppSettingSqlite = (key) => {
  try {
    initSettingsTable();
    const row = db
      .prepare(`SELECT value FROM ${TABLE_NAME} WHERE key = ?`)
      .get(key);
    return row ? row.value : null;
  } catch (err) {
    console.error(`❌ Get Setting Error (${key}):`, err.message);
    return null;
  }
};
