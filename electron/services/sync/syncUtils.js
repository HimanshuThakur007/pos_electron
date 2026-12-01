import { BrowserWindow } from "electron";
import { getLoginSession } from "../../repositories/session.sqlite.repo.js";

/**
 * Returns a random integer in [0, maxMs).
 */
export function jitter(maxMs) {
  return Math.floor(Math.random() * maxMs);
}

export function getAuthToken() {
  const session = getLoginSession() || {};
  return session.token || session.auth_token || "";
}

export function sendStatusToRenderer(status, metrics = null) {
  BrowserWindow.getAllWindows().forEach((win) => {
    if (!win.isDestroyed())
      win.webContents.send("sync-status-change", { status, metrics });
  });
}

export function extractErrorSummary(body, maxLen = 250) {
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  return raw.substring(0, maxLen);
}

export function convertToIST(utcDateString) {
  const date = utcDateString ? new Date(utcDateString) : new Date();
  if (isNaN(date.getTime())) {
    console.warn(
      `⚠️ convertToIST received invalid date: "${utcDateString}", falling back to now`,
    );
    return convertToIST(null);
  }
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
}

export function getDynamicDateRanges(dateStr) {
  const date = dateStr ? new Date(dateStr) : new Date();
  if (isNaN(date.getTime()))
    return getDynamicDateRanges(new Date().toISOString());
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const hour = date.getHours();
  const isNextFy = month >= 4;
  const startYear = isNextFy ? year : year - 1;
  const endYear = startYear + 1;
  return {
    financial_year: String(endYear).slice(-2),
    fin_year: `${startYear}-${String(endYear).slice(-2)}`,
    month_range: `${year}-${String(month).padStart(2, "0")}`,
    hour_range: `${String(hour).padStart(2, "0")}-${String(hour + 1).padStart(2, "0")}`,
  };
}

export const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
