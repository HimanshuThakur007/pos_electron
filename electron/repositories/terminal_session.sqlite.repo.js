import { db } from "../database/sqlite.js";

const TABLE_NAME = "terminal_sessions";

// ======================================================
// FORMAT DATES TO IST
// ======================================================

const formatDatesToIST = (session) => {
  if (!session) return null;

  const toIST = (dateStr) => {
    if (!dateStr) return dateStr;

    let isoStr = dateStr;

    // SQLite datetime fix
    if (
      typeof dateStr === "string" &&
      !dateStr.includes("T") &&
      !dateStr.endsWith("Z")
    ) {
      isoStr = dateStr.replace(" ", "T") + "Z";
    }

    const d = new Date(isoStr);

    if (isNaN(d.getTime())) {
      return dateStr;
    }

    const parts = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).formatToParts(d);

    const get = (type) => parts.find((p) => p.type === type)?.value ?? "00";

    const ampm = (
      parts.find((p) => p.type === "dayPeriod")?.value || ""
    ).toUpperCase();

    return `${get("day")}-${get("month")}-${get("year")} ${get("hour")}:${get("minute")}:${get("second")} ${ampm}`.trim();
  };

  return {
    ...session,

    // RAW UTC VALUES
    raw_opened_at: session.opened_at,
    raw_closed_at: session.closed_at,

    // IST DISPLAY VALUES
    created_at: toIST(session.created_at),
    updated_at: toIST(session.updated_at),
    opened_at: toIST(session.opened_at),
    closed_at: toIST(session.closed_at),
  };
};

// ======================================================
// CREATE TABLE
// ======================================================

export const createTerminalSessionTable = () => {
  try {
    db.prepare(
      `
      CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        shift_id INTEGER,
        user_id INTEGER NOT NULL,
        terminal_id INTEGER,
        branch_code TEXT NOT NULL,
        terminal_code TEXT NOT NULL,
        opening_amount REAL NOT NULL DEFAULT 0,
        closing_amount REAL,
        expected_amount REAL,
        difference REAL,
        cash_amount REAL,
        card_amount REAL,
        upi_amount REAL,
        cash_expected REAL,
        card_expected REAL,
        upi_expected REAL,
        cash_difference REAL,
        card_difference REAL,
        upi_difference REAL,
        status TEXT NOT NULL DEFAULT 'open',
        opened_at TEXT,
        closed_at TEXT,
        notes TEXT,
        sync_status INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `,
    ).run();

    // =========================================
    // SAFE MIGRATIONS
    // =========================================

    const addColumn = (column, type) => {
      try {
        db.prepare(
          `ALTER TABLE ${TABLE_NAME} ADD COLUMN ${column} ${type}`,
        ).run();
      } catch (e) {}
    };

    addColumn("shift_id", "INTEGER");
    addColumn("sync_status", "INTEGER DEFAULT 0");
    addColumn("cash_amount", "REAL");
    addColumn("card_amount", "REAL");
    addColumn("upi_amount", "REAL");
    addColumn("cash_expected", "REAL");
    addColumn("card_expected", "REAL");
    addColumn("upi_expected", "REAL");
    addColumn("cash_difference", "REAL");
    addColumn("card_difference", "REAL");
    addColumn("upi_difference", "REAL");

    // =========================================
    // INDEXES
    // =========================================

    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_ts_user_id ON ${TABLE_NAME}(user_id)`,
    ).run();

    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_ts_terminal_id ON ${TABLE_NAME}(terminal_id)`,
    ).run();

    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_ts_status ON ${TABLE_NAME}(status)`,
    ).run();

    // console.log(`✅ ${TABLE_NAME} Table Initialized`);

    // =========================================
    // DEBUG LOGS
    // =========================================

    try {
      const rowCount = db
        .prepare(`SELECT COUNT(*) as count FROM ${TABLE_NAME}`)
        .get();

      if (rowCount?.count > 0) {
        const sample = db
          .prepare(`SELECT * FROM ${TABLE_NAME} ORDER BY id DESC LIMIT 2`)
          .all();
      }
    } catch (e) {}
  } catch (err) {
    console.error(`❌ Create ${TABLE_NAME} Table Error:`, err.message);
  }
};

// ======================================================
// INIT TABLE
// ======================================================

createTerminalSessionTable();

// ======================================================
// OPEN SESSION
// ======================================================

export const openTerminalSessionSqlite = (data) => {
  try {
    const stmt = db.prepare(`
      INSERT INTO ${TABLE_NAME} (
        shift_id,
        user_id,
        terminal_id,
        branch_code,
        terminal_code,
        opening_amount,
        status,
        opened_at,
        notes,
        sync_status,
        created_at,
        updated_at
      )
      VALUES (
        @shift_id,
        @user_id,
        @terminal_id,
        @branch_code,
        @terminal_code,
        @opening_amount,
        @status,
        @opened_at,
        @notes,
        @sync_status,
        @created_at,
        @updated_at
      )
    `);

    const now = new Date().toISOString();

    const payload = {
      shift_id: data.shift_id || data.id || null,
      user_id: data.user_id,
      terminal_id: data.terminal_id || null,
      branch_code: String(data.branch_code || "").trim(),
      terminal_code: String(data.terminal_code || "").trim(),
      opening_amount: Number(data.opening_amount || 0),
      status: data.status || "open",
      opened_at: data.opened_at || now,
      notes: data.notes || null,
      sync_status: data.sync_status !== undefined ? data.sync_status : 0,
      created_at: data.created_at || now,
      updated_at: data.updated_at || now,
    };

    const info = stmt.run(payload);

    return info.lastInsertRowid;
  } catch (err) {
    console.error("❌ Open Terminal Session Error:", err.message);

    throw err;
  }
};

// ======================================================
// GET PENDING SESSIONS
// ======================================================

export const getPendingTerminalSessions = () => {
  try {
    return db
      .prepare(
        `
        SELECT *
        FROM ${TABLE_NAME}
        WHERE sync_status IN (0, 2)
        ORDER BY id ASC
      `,
      )
      .all();
  } catch (err) {
    console.error("❌ getPendingTerminalSessions Error:", err.message);

    return [];
  }
};

// ======================================================
// MARK SESSION SYNCED
// ======================================================

export const markTerminalSessionSynced = (id, serverShift) => {
  if (!serverShift || !serverShift.id) {
    return;
  }

  try {
    db.prepare(
      `
      UPDATE ${TABLE_NAME}
      SET
        sync_status = CASE
          WHEN status = 'closed' THEN 2
          ELSE 1
        END,
        shift_id = ?,
        terminal_id = COALESCE(?, terminal_id),
        updated_at = ?
      WHERE id = ?
    `,
    ).run(
      serverShift.id,
      serverShift.terminal_id || null,
      new Date().toISOString(),
      id,
    );
  } catch (err) {
    console.error("❌ markTerminalSessionSynced Error:", err.message);
  }
};

// ======================================================
// FULLY SYNCED
// ======================================================

export const markTerminalSessionFullySynced = (id) => {
  try {
    db.prepare(
      `
      UPDATE ${TABLE_NAME}
      SET
        sync_status = 1,
        updated_at = ?
      WHERE id = ?
    `,
    ).run(new Date().toISOString(), id);
  } catch (err) {
    console.error("❌ markTerminalSessionFullySynced Error:", err.message);
  }
};

// ======================================================
// CLOSE SESSION
// ======================================================

export const closeTerminalSessionSqlite = (id, data) => {
  try {
    const stmt = db.prepare(`
      UPDATE ${TABLE_NAME}
      SET
        closing_amount = @closing_amount,
        expected_amount = @expected_amount,
        difference = @difference,
        cash_amount = @cash_amount,
        card_amount = @card_amount,
        upi_amount = @upi_amount,
        cash_expected = @cash_expected,
        card_expected = @card_expected,
        upi_expected = @upi_expected,
        cash_difference = @cash_difference,
        card_difference = @card_difference,
        upi_difference = @upi_difference,
        notes = COALESCE(@notes, notes),
        status = 'closed',
        closed_at = @closed_at,
        updated_at = @updated_at,
        sync_status = CASE
          WHEN sync_status = 0 THEN 0
          ELSE @sync_status
        END
      WHERE id = @id
    `);

    stmt.run({
      id,
      closing_amount: Number(data.closing_amount || 0),
      expected_amount: Number(data.expected_amount || 0),
      difference: Number(data.difference || 0),
      cash_amount: Number(data.cash_amount || 0),
      card_amount: Number(data.card_amount || 0),
      upi_amount: Number(data.upi_amount || 0),
      cash_expected: Number(data.cash_expected || 0),
      card_expected: Number(data.card_expected || 0),
      upi_expected: Number(data.upi_expected || 0),
      cash_difference: Number(data.cash_difference || 0),
      card_difference: Number(data.card_difference || 0),
      upi_difference: Number(data.upi_difference || 0),
      notes: data.notes || null,
      sync_status: data.sync_status !== undefined ? data.sync_status : 2,
      closed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return true;
  } catch (err) {
    console.error("❌ Close Terminal Session Error:", err.message);

    return false;
  }
};

// ======================================================
// PREVIOUS DAY CHECK HELPER
// ======================================================

export const checkIfSessionIsPreviousDay = (session) => {
  if (!session) return false;
  const dateStr = String(
    session.opened_at || session.raw_opened_at || session.created_at || "",
  ).trim();
  if (!dateStr) return false;

  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  const todayDDMMYYYY = `${dd}-${mm}-${yyyy}`;
  const todayYYYYMMDD = `${yyyy}-${mm}-${dd}`;

  if (
    dateStr.startsWith(todayDDMMYYYY) ||
    dateStr.startsWith(todayYYYYMMDD)
  ) {
    return false;
  }

  let openedDate = new Date(dateStr);
  const ddMatch = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})/);

  if (ddMatch) {
    openedDate = new Date(
      Number(ddMatch[3]),
      Number(ddMatch[2]) - 1,
      Number(ddMatch[1]),
    );
  } else if (!dateStr.includes("T") && dateStr.includes(" ")) {
    openedDate = new Date(dateStr.replace(" ", "T") + "Z");
  }

  if (!isNaN(openedDate.getTime())) {
    const openedDay = new Date(
      openedDate.getFullYear(),
      openedDate.getMonth(),
      openedDate.getDate(),
    ).getTime();
    const todayDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ).getTime();
    return openedDay < todayDay;
  }

  return false;
};

// ======================================================
// GET ACTIVE SESSION
// ======================================================

export const getActiveTerminalSessionSqlite = (branch_code, terminal_code) => {
  try {
    const bCode = String(branch_code || "")
      .trim()
      .toLowerCase();

    const tCode = String(terminal_code || "")
      .trim()
      .toLowerCase();

    const session = db
      .prepare(
        `
        SELECT *
        FROM ${TABLE_NAME}
        WHERE LOWER(TRIM(CAST(branch_code AS TEXT))) = ?
          AND LOWER(TRIM(CAST(terminal_code AS TEXT))) = ?
          AND LOWER(TRIM(CAST(status AS TEXT))) = 'open'
        ORDER BY id DESC
        LIMIT 1
      `,
      )
      .get(bCode, tCode);

    if (!session) {
      return null;
    }

    const isPreviousDay = checkIfSessionIsPreviousDay(session);

    return formatDatesToIST({
      ...session,
      isPreviousDay,
    });
  } catch (err) {
    console.error("❌ Get Active Terminal Session Error:", err.message);

    return null;
  }
};

// ======================================================
// CHECK IF PREVIOUS DAY END IS PENDING
// ======================================================

export const isPreviousDayEndPendingSqlite = (branch_code, terminal_code) => {
  try {
    let session = getActiveTerminalSessionSqlite(branch_code, terminal_code);
    if (session && session.isPreviousDay) {
      return true;
    }
    // If no terminal code provided or specific check returned false, check any open session for the branch
    if (!session && branch_code) {
      const bCode = String(branch_code || "").trim().toLowerCase();
      const row = db
        .prepare(
          `
          SELECT *
          FROM ${TABLE_NAME}
          WHERE LOWER(TRIM(CAST(branch_code AS TEXT))) = ?
            AND LOWER(TRIM(CAST(status AS TEXT))) = 'open'
          ORDER BY id DESC
          LIMIT 1
        `,
        )
        .get(bCode);
      if (row) {
        return checkIfSessionIsPreviousDay(row);
      }
    }
    return false;
  } catch (err) {
    console.error("❌ Check Previous Day End Pending Error:", err.message);
    return false;
  }
};

// ======================================================
// CLEAR TABLE
// ======================================================

export const clearTerminalSessionsSqlite = () => {
  try {
    db.prepare(`DELETE FROM ${TABLE_NAME}`).run();

    db.prepare(`DELETE FROM sqlite_sequence WHERE name='${TABLE_NAME}'`).run();
  } catch (err) {
    console.error(`❌ Clear ${TABLE_NAME} Error:`, err.message);
  }
};

// ======================================================
// LAST CLOSED SESSION
// ======================================================

export const getLastClosedSessionSqlite = (branch_code, terminal_code) => {
  try {
    const bCode = String(branch_code || "")
      .trim()
      .toLowerCase();

    const tCode = String(terminal_code || "")
      .trim()
      .toLowerCase();

    const session = db
      .prepare(
        `
        SELECT *
        FROM ${TABLE_NAME}
        WHERE LOWER(TRIM(CAST(branch_code AS TEXT))) = ?
          AND LOWER(TRIM(CAST(terminal_code AS TEXT))) = ?
          AND LOWER(TRIM(CAST(status AS TEXT))) = 'closed'
        ORDER BY closed_at DESC, id DESC
        LIMIT 1
      `,
      )
      .get(bCode, tCode);

    return formatDatesToIST(session);
  } catch (err) {
    console.error("❌ Get Last Closed Session Error:", err.message);

    return null;
  }
};
