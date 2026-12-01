export interface TimeValidationResult {
  isValid: boolean;
  serverTime: string;
  serverTimezone: string;
  laptopTime: string;
  laptopTimezone: string;
  diffMinutes: number;
  message?: string;
}

/**
 * Validates that local laptop system clock matches the server time within allowed tolerance.
 * @param serverTimeStr - e.g. "2026-11-23 11:20:26"
 * @param serverTimezone - e.g. "Asia/Kolkata"
 * @param maxDiffMinutes - Maximum allowed clock discrepancy in minutes (defaults to 5)
 */
export function validateSystemTime(
  serverTimeStr?: string,
  serverTimezone: string = "Asia/Kolkata",
  maxDiffMinutes: number = 5,
): TimeValidationResult {
  const localDate = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const formatDT = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

  const laptopTime = formatDT(localDate);
  const laptopTimezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Local";

  if (!serverTimeStr) {
    return {
      isValid: true,
      serverTime: "",
      serverTimezone,
      laptopTime,
      laptopTimezone,
      diffMinutes: 0,
    };
  }

  // Format expected: "YYYY-MM-DD HH:mm:ss", e.g. "2026-11-23 11:20:26"
  let isoServerStr = serverTimeStr.trim().replace(" ", "T");
  if (!isoServerStr.includes("+") && !isoServerStr.includes("Z")) {
    isoServerStr += serverTimezone === "Asia/Kolkata" ? "+05:30" : "Z";
  }

  const serverDate = new Date(isoServerStr);

  if (isNaN(serverDate.getTime())) {
    console.warn("Invalid server_time format received:", serverTimeStr);
    return {
      isValid: true,
      serverTime: serverTimeStr,
      serverTimezone,
      laptopTime,
      laptopTimezone,
      diffMinutes: 0,
    };
  }

  const diffMs = Math.abs(localDate.getTime() - serverDate.getTime());
  const diffMinutes = Math.floor(diffMs / (1000 * 60));

  let isDateMismatch = false;
  try {
    const serverDateOnly = serverTimeStr.split(" ")[0]; // "YYYY-MM-DD"
    const localInServerTz = new Intl.DateTimeFormat("en-CA", {
      timeZone: serverTimezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(localDate); // "YYYY-MM-DD"

    if (serverDateOnly && localInServerTz && serverDateOnly !== localInServerTz) {
      isDateMismatch = true;
    }
  } catch {
    // ignore Intl errors
  }

  const isValid = !isDateMismatch && diffMinutes <= maxDiffMinutes;

  let message = "";
  if (!isValid) {
    if (isDateMismatch) {
      message = `Date mismatch: Laptop date (${laptopTime.split(" ")[0]}) differs from server date (${serverTimeStr.split(" ")[0]}).`;
    } else {
      message = `Time mismatch: Laptop clock is off by ${diffMinutes} minute${diffMinutes > 1 ? "s" : ""} from server time (${serverTimeStr}).`;
    }
  }

  return {
    isValid,
    serverTime: serverTimeStr,
    serverTimezone,
    laptopTime,
    laptopTimezone,
    diffMinutes,
    message,
  };
}
