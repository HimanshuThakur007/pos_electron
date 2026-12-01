import { db } from "../../database/sqlite.js";
import Fuse from "fuse.js";

// --- Database Helpers ---
const tableCache = new Map();
const schemaCache = new Map();

export function checkTableExists(tableName) {
  if (!tableName || !/^[a-zA-Z0-9_]+$/.test(tableName)) return false;
  if (tableCache.has(tableName)) {
    return tableCache.get(tableName);
  }
  try {
    const exists = !!db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`)
      .get(tableName);
    tableCache.set(tableName, exists);
    return exists;
  } catch (e) {
    console.error("Chatbot: Table check error:", e.message);
    return false;
  }
}

export function getColumns(tableName) {
  if (!tableName || !/^[a-zA-Z0-9_]+$/.test(tableName)) return [];
  if (schemaCache.has(tableName)) return schemaCache.get(tableName);
  try {
    const cols = db
      .prepare(`PRAGMA table_info("${tableName}")`)
      .all()
      .map((c) => c.name.toLowerCase());
    schemaCache.set(tableName, cols);
    return cols;
  } catch (e) {
    console.error(`Chatbot: Failed to get columns for ${tableName}`, e.message);
    return [];
  }
}

export function resolveTxTable(fyCode) {
  if (!fyCode || !/^[a-zA-Z0-9_]+$/.test(fyCode)) return null;
  if (checkTableExists(`sl_head${fyCode}`)) return `sl_head${fyCode}`;
  if (checkTableExists(`sl_transaction${fyCode}`))
    return `sl_transaction${fyCode}`;
  return null;
}

// --- Conversation Context ---
const conversationContexts = new Map();

setInterval(
  () => {
    const now = Date.now();
    for (const [sessionId, context] of conversationContexts.entries()) {
      if (now - context.updatedAt > 30 * 60 * 1000) {
        conversationContexts.delete(sessionId);
      }
    }
  },
  10 * 60 * 1000,
);

export function getContext(sessionId) {
  const now = Date.now();
  let context = conversationContexts.get(sessionId);
  if (!context) {
    context = { lastItemCode: null, lastBillNo: null, updatedAt: now };
    conversationContexts.set(sessionId, context);
  } else {
    context.updatedAt = now;
  }
  return context;
}

// --- Fuzzy Search Utilities ---
export function fuzzyIncludes(text, phrase, tolerance = 2) {
  if (text.includes(phrase)) return true;
  const phraseWords = phrase.split(/\s+/);
  const textWords = text.split(/\W+/).filter(Boolean);

  if (phraseWords.length === 1) {
    const currentTolerance = phrase.length <= 4 ? 1 : tolerance;
    const threshold = Math.min(currentTolerance / phrase.length, 0.4);
    const fuse = new Fuse(textWords, {
      includeScore: true,
      threshold,
      distance: 100,
    });
    return fuse.search(phrase).length > 0;
  } else {
    const windows = [];
    for (let i = 0; i <= textWords.length - phraseWords.length; i++) {
      windows.push(textWords.slice(i, i + phraseWords.length).join(" "));
    }
    const currentTolerance = phrase.length <= 6 ? 1 : tolerance;
    const threshold = Math.min(currentTolerance / phrase.length, 0.4);
    const fuse = new Fuse(windows, {
      includeScore: true,
      threshold,
      distance: 100,
    });
    return fuse.search(phrase).length > 0;
  }
  return false;
}
