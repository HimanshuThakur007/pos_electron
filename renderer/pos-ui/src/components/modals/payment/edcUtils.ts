// Reverse Terminal Code Helper: A <-> Z, B <-> Y, C <-> X, etc.
export const getReversedTerminalCode = (code: string): string => {
  if (!code) return "Z";
  const trimmed = code.trim().toUpperCase();
  return trimmed
    .split("")
    .map((ch) => {
      const charCode = ch.charCodeAt(0);
      if (charCode >= 65 && charCode <= 90) {
        return String.fromCharCode(90 - (charCode - 65));
      }
      return ch;
    })
    .join("");
};

export const selectDefaultEdcMachine = (list: any[], targetCode: string): any => {
  if (!Array.isArray(list) || list.length === 0) return null;
  const matched =
    list.find((item: any) => {
      const rawCode = (item.terminal_code || item.terminal_name || "")
        .toString()
        .trim()
        .toUpperCase();
      const revCode = getReversedTerminalCode(rawCode);
      return revCode === targetCode || rawCode === targetCode;
    }) ||
    list.find((item: any) => {
      const rawCode = (item.terminal_code || item.terminal_name || "")
        .toString()
        .trim()
        .toUpperCase();
      return (
        rawCode.includes(targetCode) ||
        targetCode.includes(rawCode) ||
        rawCode === "A" ||
        rawCode === "Z"
      );
    }) ||
    list[0];
  return matched;
};
