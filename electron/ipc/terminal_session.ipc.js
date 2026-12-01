import { ipcMain } from "electron";
import {
  openTerminalSessionSqlite,
  closeTerminalSessionSqlite,
  getActiveTerminalSessionSqlite,
  getLastClosedSessionSqlite,
} from "../repositories/terminal_session.sqlite.repo.js";
import { API_BASE_URL2 } from "../config.js";
import { getLoginSession } from "../repositories/session.sqlite.repo.js";
import { triggerShiftSync } from "../services/shiftSync.js";
import { syncStockData } from "../services/sync.js";
import { db } from "../database/sqlite.js";

ipcMain.handle("open-terminal-session", async (_, data) => {
  try {
    const sessionConfig = getLoginSession() || {};
    const token = sessionConfig.token || sessionConfig.auth_token || "";

    let shift = null;
    let sync_status = 0;

    try {
      const payload = {
        opening_amount: data.opening_amount,
        branch_code: data.branch_code,
        terminal_code: data.terminal_code,
        opened_at: new Date().toISOString(),
      };

      let response = await fetch(`${API_BASE_URL2}/shifts/open`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const respClone = response.clone();
        const json = await respClone.json().catch(() => null);
        if (json && json.shift && json.shift.id) {
          const localClosed = db
            .prepare(
              `SELECT id, status FROM terminal_sessions WHERE shift_id = ? AND status = 'closed'`,
            )
            .get(json.shift.id);

          if (localClosed) {
            console.log(
              "IPC: Force closing stuck backend shift",
              json.shift.id,
            );
            await fetch(`${API_BASE_URL2}/shifts/${json.shift.id}/close`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                closing_amount: 0,
                notes: "Auto-closing stuck backend shift due to local close",
              }),
            }).catch((err) => console.error("Force close failed:", err));

            response = await fetch(`${API_BASE_URL2}/shifts/open`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify(payload),
            });
          }
        }
      }

      if (response.ok) {
        const json = await response.json();
        if (json.shift) {
          shift = {
            opened_at: payload.opened_at,
            ...data, // Keep the requested branch/terminal codes
            ...json.shift, // Overlay server properties (shift_id)
            branch_code: data.branch_code, // ENFORCE correct local branch code over server's
            terminal_code: data.terminal_code, // ENFORCE correct local terminal code over server's
            shift_id: json.shift.id, // Explicitly map server's ID
            status: "open", // Force local status to lowercase 'open'
          };
          if (!shift.opened_at && shift.created_at)
            shift.opened_at = shift.created_at;
          if (!shift.opened_at) shift.opened_at = payload.opened_at;
          sync_status = 1; // Successfully synced with server
        }
      } else {
        const json = await response.json().catch(() => null);
        if (json && json.shift) {
          shift = {
            opened_at: payload.opened_at,
            ...data,
            ...json.shift,
            branch_code: data.branch_code,
            terminal_code: data.terminal_code,
            shift_id: json.shift.id,
            status: "open",
          };
          if (!shift.opened_at && shift.created_at)
            shift.opened_at = shift.created_at;
          if (!shift.opened_at) shift.opened_at = payload.opened_at;
          sync_status = 1; // Mark as synced if the server provides the shift
        }
      }
    } catch (apiError) {
      console.warn(
        "⚠️ API open shift failed, falling back to local:",
        apiError.message,
      );
    }

    // If API call failed or didn't return shift, create local dummy shift
    if (!shift) {
      shift = {
        user_id: data.user_id,
        terminal_id: data.terminal_id || null,
        branch_code: data.branch_code,
        terminal_code: data.terminal_code,
        opening_amount: data.opening_amount,
        status: "open",
        opened_at: new Date().toISOString(),
        notes: data.notes || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      sync_status = 0;
    }

    shift.sync_status = sync_status;

    let sessionId;
    try {
      const bCode = String(data.branch_code || "")
        .trim()
        .toLowerCase();
      const tCode = String(data.terminal_code || "")
        .trim()
        .toLowerCase();

      const lastSession = db
        .prepare(
          `
        SELECT id, opened_at FROM terminal_sessions 
        WHERE LOWER(TRIM(CAST(branch_code AS TEXT))) = ? 
          AND LOWER(TRIM(CAST(terminal_code AS TEXT))) = ?
        ORDER BY id DESC LIMIT 1
      `,
        )
        .get(bCode, tCode);

      let isToday = false;
      if (lastSession && lastSession.opened_at) {
        const dateStr = String(lastSession.opened_at).trim();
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
          isToday = true;
        } else {
          let openedDate = new Date(lastSession.opened_at);
          const ddMatch = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})/);
          if (ddMatch) {
            openedDate = new Date(
              Number(ddMatch[3]),
              Number(ddMatch[2]) - 1,
              Number(ddMatch[1]),
            );
          } else if (
            typeof lastSession.opened_at === "string" &&
            !lastSession.opened_at.includes("T")
          ) {
            openedDate = new Date(
              lastSession.opened_at.replace(" ", "T") + "Z",
            );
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
            isToday = openedDay === todayDay;
          }
        }
      }

      if (isToday) {
        db.prepare(
          `
          UPDATE terminal_sessions 
          SET status = 'open', 
              opening_amount = ?, 
              closing_amount = NULL, 
              expected_amount = NULL,
              closed_at = NULL,
              notes = ?,
              shift_id = COALESCE(?, shift_id), 
              sync_status = ?, 
              updated_at = ?
          WHERE id = ?
        `,
        ).run(
          Number(shift.opening_amount || data.opening_amount || 0),
          shift.notes || null,
          shift.shift_id || null,
          shift.sync_status || 0,
          new Date().toISOString(),
          lastSession.id,
        );
        sessionId = lastSession.id;
      } else {
        sessionId = openTerminalSessionSqlite(shift);
      }
    } catch (e) {
      console.error(
        "⚠️ Failed to update existing shift, falling back to insert",
        e,
      );
      sessionId = openTerminalSessionSqlite(shift);
    }

    shift.id = sessionId; // Ensure the frontend gets the local SQLite ID to close it later

    if (sync_status === 0) {
      triggerShiftSync();
    }

    const targetBranchCode =
      data.branch_code || shift.branch_code || sessionConfig.branch_code || "";
    if (targetBranchCode) {
      console.log(
        `🔄 Day started. Triggering stock sync for branch: ${targetBranchCode}`,
      );
      syncStockData(targetBranchCode, true).catch((err) =>
        console.error("❌ Post-day-start stock sync error:", err),
      );
    }

    return { success: true, sessionId, session: shift };
  } catch (error) {
    console.error("IPC: Failed to open terminal session", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle("close-terminal-session", async (_, { id, data }) => {
  try {
    const sessionConfig = getLoginSession() || {};
    const token = sessionConfig.token || sessionConfig.auth_token || "";

    let sync_status = 2; // Assume close is pending by default
    try {
      let terminalId = data.shift_id;

      // If the frontend didn't pass the shift_id (e.g., restoring a previous day's shift),
      // fetch it directly from the local database using the internal SQLite id.
      if (!terminalId) {
        try {
          const row = db
            .prepare(`SELECT shift_id FROM terminal_sessions WHERE id = ?`)
            .get(id);
          if (row && row.shift_id) {
            terminalId = row.shift_id;
          }
        } catch (dbErr) {
          console.error("Failed to fetch shift_id from DB:", dbErr.message);
        }
      }

      if (terminalId) {
        const closePayload = {
          closing_amount: data.closing_amount,
          cash_amount: data.cash_amount || 0,
          card_amount: data.card_amount || 0,
          upi_amount: data.upi_amount || 0,
          notes: data.notes || "Cash verified and closed successfully",
        };
        const response = await fetch(
          `${API_BASE_URL2}/shifts/${terminalId}/close`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(closePayload),
          },
        );

        if (!response.ok) {
          console.warn(`⚠️ API close shift failed: HTTP ${response.status}`);
          const result = await response.json().catch(() => null);
          if (
            response.status === 404 ||
            (result &&
              result.message &&
              result.message.toLowerCase().includes("already closed"))
          ) {
            sync_status = 1;
          }
        } else {
          const result = await response.json().catch(() => null);
          sync_status = 1; // Fully synced
        }
      }
    } catch (apiError) {
      console.warn("⚠️ API close shift network error:", apiError.message);
    }

    data.sync_status = sync_status;
    const success = closeTerminalSessionSqlite(id, data);

    if (sync_status !== 1) {
      triggerShiftSync();
    }

    if (success) {
      let targetBranchCode =
        sessionConfig.branch_code || data.branch_code || "";
      if (!targetBranchCode && id) {
        try {
          const row = db
            .prepare(`SELECT branch_code FROM terminal_sessions WHERE id = ?`)
            .get(id);
          if (row && row.branch_code) {
            targetBranchCode = row.branch_code;
          }
        } catch (dbErr) {
          console.error(
            "Failed to fetch branch_code for stock sync:",
            dbErr.message,
          );
        }
      }

      if (targetBranchCode) {
        console.log(
          `🔄 Day End completed. Triggering stock sync for branch: ${targetBranchCode}`,
        );
        syncStockData(targetBranchCode, true).catch((err) =>
          console.error("❌ Post-day-end stock sync error:", err),
        );
      }
    }

    return { success };
  } catch (error) {
    console.error("IPC: Failed to close terminal session", error);
    return { success: false, error: error.message };
  }
});

// ipcMain.handle(
//   "get-active-terminal-session",
//   async (_, { branch_code, terminal_code }) => {
//     try {
//       const session = getActiveTerminalSessionSqlite(
//         branch_code,
//         terminal_code,
//       );
//       return { success: true, session };
//     } catch (error) {
//       console.error("IPC: Failed to get active terminal session", error);
//       return { success: false, error: error.message, session: null };
//     }
//   },
// );

ipcMain.handle(
  "get-active-terminal-session",
  async (_, { branch_code, terminal_code }) => {
    try {
      const session = getActiveTerminalSessionSqlite(
        branch_code,
        terminal_code,
      );

      return {
        success: true,
        session,
        isPreviousDay: session?.isPreviousDay || false,
      };
    } catch (error) {
      console.error("IPC: Failed to get active terminal session", error);

      return {
        success: false,
        error: error.message,
        session: null,
        isPreviousDay: false,
      };
    }
  },
);

ipcMain.handle(
  "get-last-closed-session",
  async (_, { branch_code, terminal_code }) => {
    try {
      const session = getLastClosedSessionSqlite(branch_code, terminal_code);
      return { success: true, session };
    } catch (error) {
      console.error("IPC: Failed to get last closed session", error);
      return { success: false, error: error.message, session: null };
    }
  },
);
