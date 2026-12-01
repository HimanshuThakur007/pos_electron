import { db } from "../database/sqlite.js";

const log = console;

export function runDatabaseCleanup() {
  try {
    log.info("🧹 Running 7-day database cleanup...");
    const days = 7;

    // Core master data and system tables that should NEVER be purged by time
    const excludedTables = [
      "items",
      "items_temp",
      "wms_stock_in_hand",
      "wms_stock_in_hand_temp",
      "m99_reg_offer",
      "m99_reg_offer_temp",
      "branches",
      "branches_temp",
      "invoice_series",
      "remembered_users",
      "sqlite_sequence",
      "sessions",
      "users_cache",
    ];

    db.transaction(() => {
      const tables = db
        .prepare(`SELECT name FROM sqlite_master WHERE type='table'`)
        .all();

      for (const { name } of tables) {
        if (excludedTables.includes(name)) continue;

        const columns = db.prepare(`PRAGMA table_info("${name}")`).all();
        let dateCol =
          columns.find((c) => c.name === "created_at") ||
          columns.find((c) => c.name === "closed_at") ||
          columns.find((c) => c.name === "time");

        if (dateCol) {
          const info = db
            .prepare(
              `DELETE FROM "${name}" WHERE datetime("${dateCol.name}") < datetime('now', '-${days} days')`,
            )
            .run();
          if (info.changes > 0)
            log.info(
              `🗑️ Deleted ${info.changes} old rows from ${name} (older than ${days} days)`,
            );
        }
      }
    })();
    log.info("✅ Database cleanup completed.");
  } catch (err) {
    log.error("❌ Database cleanup failed:", err.message);
  }
}
