import { LINE_WIDTH } from "./printConfig.js";

export function line() {
  return "-".repeat(LINE_WIDTH);
}

export function center(text = "") {
  text = text.toString();
  if (text.length >= LINE_WIDTH) return text.substring(0, LINE_WIDTH);
  const space = Math.floor((LINE_WIDTH - text.length) / 2);
  return " ".repeat(space) + text;
}

export function leftRight(left = "", right = "") {
  left = left.toString();
  right = right.toString();
  const space = LINE_WIDTH - left.length - right.length;
  return left + " ".repeat(Math.max(0, space)) + right;
}

export function col(text, width, align = "LEFT") {
  text = (text ?? "").toString();

  if (text.length > width) text = text.substring(0, width);

  if (align === "RIGHT") return text.padStart(width);
  if (align === "CENTER") {
    const space = width - text.length;
    const left = Math.floor(space / 2);
    return " ".repeat(left) + text + " ".repeat(space - left);
  }
  return text.padEnd(width);
}

export function numberToWords(amount) {
  const n = Math.floor(Math.abs(amount));
  const paise = Math.round((Math.abs(amount) - n) * 100);

  if (amount === 0) return "Rupees Zero Only";

  const a = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const b = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  function inWords(num) {
    if (num === 0) return "";
    if (num < 20) return a[num];
    if (num < 100)
      return (
        b[Math.floor(num / 10)] +
        (num % 10 !== 0 ? " " + a[num % 10] : "")
      );
    if (num < 1000)
      return (
        a[Math.floor(num / 100)] +
        " Hundred" +
        (num % 100 !== 0 ? " " + inWords(num % 100) : "")
      );
    if (num < 100000)
      return (
        inWords(Math.floor(num / 1000)) +
        " Thousand" +
        (num % 1000 !== 0 ? " " + inWords(num % 1000) : "")
      );
    if (num < 10000000)
      return (
        inWords(Math.floor(num / 100000)) +
        " Lakh" +
        (num % 100000 !== 0 ? " " + inWords(num % 100000) : "")
      );
    return (
      inWords(Math.floor(num / 10000000)) +
      " Crore" +
      (num % 10000000 !== 0 ? " " + inWords(num % 10000000) : "")
    );
  }

  let str = "Rupees " + inWords(n);
  if (paise > 0) {
    str += " and " + inWords(paise) + " Paise";
  }
  str += " Only";
  return str;
}

export function wrapText(text, width) {
  const words = text.split(" ");
  const lines = [];
  let current = "";

  words.forEach((w) => {
    if ((current + " " + w).trim().length > width) {
      lines.push(current);
      current = w;
    } else {
      current = (current + " " + w).trim();
    }
  });

  if (current) lines.push(current);
  return lines;
}
