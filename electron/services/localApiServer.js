import http from "http";
import URL from "url";
import { db } from "../database/sqlite.js";
import { getLoginSession } from "../repositories/session.sqlite.repo.js";

let server = null;
let currentPort = 9090;

/**
 * Helper to send JSON responses with CORS headers
 */
function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  });
  res.end(JSON.stringify(data, null, 2));
}

/**
 * Local REST API Server for inspecting SQLite database and app status without GUI tools.
 * Runs strictly on localhost (127.0.0.1).
 */
export function startLocalApiServer(preferredPort = 9090) {
  if (server) return;

  currentPort = preferredPort;

  server = http.createServer((req, res) => {
    // Handle CORS preflight
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      });
      res.end();
      return;
    }

    if (req.method !== "GET") {
      return sendJson(res, 405, {
        error: "Method Not Allowed. Only GET requests are supported.",
      });
    }

    const parsedUrl = URL.parse(req.url, true);
    const pathname = parsedUrl.pathname;
    const queryParams = parsedUrl.query;

    try {
      // 1. Root / Status Endpoint
      if (
        pathname === "/" ||
        pathname === "/api" ||
        pathname === "/api/status"
      ) {
        const session = getLoginSession() || {};
        const tables = db
          .prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
          )
          .all();

        return sendJson(res, 200, {
          status: "online",
          name: "M99 Desktop POS Local Database & API Inspection Server",
          port: currentPort,
          session: {
            user_id: session.user_id || null,
            user_name: session.user_name || null,
            branch_code: session.branch_code || null,
            terminal_code: session.terminal_code || null,
            fy_code: session.fy_code || null,
          },
          total_tables: tables.length,
          endpoints: [
            "GET /api/status",
            "GET /api/tables",
            "GET /api/tables/:tableName?limit=50&page=1&search=",
            "GET /api/schema/:tableName",
            "GET /api/query?sql=SELECT...",
            "GET /api/transactions?fy_code=",
            "GET /api/stocks?limit=50",
            "GET /api/items?limit=50",
            "GET /api/schemes",
            "GET /api/sync-queue",
          ],
        });
      }

      // 2. List All Tables with Row Counts
      if (pathname === "/api/tables") {
        const tables = db
          .prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
          )
          .all();

        const tableDetails = tables.map((t) => {
          let count = 0;
          try {
            const countRow = db
              .prepare(`SELECT COUNT(*) as cnt FROM "${t.name}"`)
              .get();
            count = countRow ? countRow.cnt : 0;
          } catch (e) {}

          return {
            table_name: t.name,
            row_count: count,
          };
        });

        return sendJson(res, 200, {
          total_tables: tableDetails.length,
          tables: tableDetails,
        });
      }

      // 3. Get Schema of a Table
      if (pathname.startsWith("/api/schema")) {
        let tableName = queryParams.table;
        if (!tableName && pathname.split("/")[3]) {
          tableName = pathname.split("/")[3];
        }

        if (!tableName) {
          return sendJson(res, 400, { error: "Missing table name parameter" });
        }

        const tableInfo = db.prepare(`PRAGMA table_info("${tableName}")`).all();
        return sendJson(res, 200, {
          table_name: tableName,
          columns: tableInfo,
        });
      }

      // 4. Query Specific Table Rows: GET /api/tables/:tableName
      if (pathname.startsWith("/api/tables/")) {
        const tableName = pathname.replace("/api/tables/", "").trim();
        if (!tableName) {
          return sendJson(res, 400, { error: "Table name is required" });
        }

        const exists = db
          .prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name = ?",
          )
          .get(tableName);

        if (!exists) {
          return sendJson(res, 404, {
            error: `Table '${tableName}' not found in SQLite database.`,
          });
        }

        const limit = Math.min(
          Math.max(parseInt(queryParams.limit) || 50, 1),
          500,
        );
        const page = Math.max(parseInt(queryParams.page) || 1, 1);
        const offset = (page - 1) * limit;

        const totalRow = db
          .prepare(`SELECT COUNT(*) as total FROM "${tableName}"`)
          .get();
        const total = totalRow ? totalRow.total : 0;

        let rows = [];
        if (queryParams.search) {
          const tableInfo = db
            .prepare(`PRAGMA table_info("${tableName}")`)
            .all();
          const textCols = tableInfo
            .filter(
              (c) =>
                c.type.includes("TEXT") ||
                c.type.includes("VARCHAR") ||
                c.type.includes("CHAR"),
            )
            .map((c) => `"${c.name}" LIKE ?`)
            .join(" OR ");

          if (textCols) {
            const searchPattern = `%${queryParams.search}%`;
            const textColCount = tableInfo.filter(
              (c) =>
                c.type.includes("TEXT") ||
                c.type.includes("VARCHAR") ||
                c.type.includes("CHAR"),
            ).length;
            const searchParams = Array(textColCount).fill(searchPattern);
            rows = db
              .prepare(
                `SELECT * FROM "${tableName}" WHERE ${textCols} ORDER BY 1 DESC LIMIT ? OFFSET ?`,
              )
              .all(...searchParams, limit, offset);
          } else {
            rows = db
              .prepare(
                `SELECT * FROM "${tableName}" ORDER BY 1 DESC LIMIT ? OFFSET ?`,
              )
              .all(limit, offset);
          }
        } else {
          rows = db
            .prepare(
              `SELECT * FROM "${tableName}" ORDER BY 1 DESC LIMIT ? OFFSET ?`,
            )
            .all(limit, offset);
        }

        return sendJson(res, 200, {
          table: tableName,
          total_rows: total,
          page,
          limit,
          total_pages: Math.ceil(total / limit),
          data: rows,
        });
      }

      // 5. Raw Read-Only SQL Query: GET /api/query?sql=SELECT...
      if (pathname === "/api/query") {
        const sql = (queryParams.sql || "").trim();
        if (!sql) {
          return sendJson(res, 400, {
            error: "Query parameter 'sql' is required",
          });
        }

        const normalizedSql = sql.toUpperCase();
        if (
          !normalizedSql.startsWith("SELECT") &&
          !normalizedSql.startsWith("PRAGMA") &&
          !normalizedSql.startsWith("EXPLAIN")
        ) {
          return sendJson(res, 403, {
            error:
              "Security restriction: Only SELECT, PRAGMA, and EXPLAIN queries are permitted via Local API.",
          });
        }

        const results = db.prepare(sql).all();
        return sendJson(res, 200, {
          query: sql,
          count: results.length,
          data: results,
        });
      }

      // 6. Transactions Endpoint: GET /api/transactions
      if (pathname === "/api/transactions") {
        const session = getLoginSession() || {};
        const fy_code =
          queryParams.fy_code || session.fy_code || session.fin_year;

        if (!fy_code) {
          return sendJson(res, 400, {
            error: "Missing fy_code parameter or active login session",
          });
        }

        const tableName = `sl_head${fy_code}`;
        const exists = db
          .prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name = ?",
          )
          .get(tableName);
        if (!exists) {
          return sendJson(res, 404, {
            error: `Transaction table '${tableName}' does not exist`,
          });
        }

        const limit = Math.min(
          Math.max(parseInt(queryParams.limit) || 20, 1),
          200,
        );
        const transactions = db
          .prepare(`SELECT * FROM "${tableName}" ORDER BY id DESC LIMIT ?`)
          .all(limit);

        return sendJson(res, 200, {
          fy_code,
          count: transactions.length,
          data: transactions,
        });
      }

      // 7. Stocks Endpoint: GET /api/stocks
      if (pathname === "/api/stocks") {
        const limit = Math.min(
          Math.max(parseInt(queryParams.limit) || 50, 1),
          500,
        );
        const stocks = db
          .prepare(`SELECT * FROM stocks ORDER BY id DESC LIMIT ?`)
          .all(limit);
        const totalRow = db
          .prepare(`SELECT COUNT(*) as cnt FROM stocks`)
          .get();

        return sendJson(res, 200, {
          total_stocks: totalRow ? totalRow.cnt : 0,
          count: stocks.length,
          data: stocks,
        });
      }

      // 8. Items Endpoint: GET /api/items
      if (pathname === "/api/items") {
        const limit = Math.min(
          Math.max(parseInt(queryParams.limit) || 50, 1),
          500,
        );
        const items = db
          .prepare(`SELECT * FROM items ORDER BY id DESC LIMIT ?`)
          .all(limit);
        const totalRow = db.prepare(`SELECT COUNT(*) as cnt FROM items`).get();

        return sendJson(res, 200, {
          total_items: totalRow ? totalRow.cnt : 0,
          count: items.length,
          data: items,
        });
      }

      // 9. Schemes Endpoint: GET /api/schemes
      if (pathname === "/api/schemes") {
        const schemes = db.prepare(`SELECT * FROM schemes`).all();
        return sendJson(res, 200, {
          count: schemes.length,
          data: schemes,
        });
      }

      // 10. Sync Queue Endpoint: GET /api/sync-queue
      if (pathname === "/api/sync-queue") {
        const queue = db
          .prepare(`SELECT * FROM sync_queue ORDER BY id DESC LIMIT 100`)
          .all();
        return sendJson(res, 200, {
          count: queue.length,
          data: queue,
        });
      }

      // 404 Not Found
      return sendJson(res, 404, { error: `Endpoint '${pathname}' not found.` });
    } catch (err) {
      console.error("❌ Local API Error:", err.message);
      return sendJson(res, 500, { error: err.message });
    }
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.warn(
        `⚠️ Port ${currentPort} is in use. Trying port ${currentPort + 1}...`,
      );
      currentPort += 1;
      server.listen(currentPort, "127.0.0.1");
    } else {
      console.error("❌ Local API Server Error:", err);
    }
  });

  server.listen(currentPort, "127.0.0.1", () => {
    console.log(
      `🌐 Local Inspection API Server running at http://127.0.0.1:${currentPort}/api/status`,
    );
  });
}

export function getLocalApiPort() {
  return currentPort;
}
