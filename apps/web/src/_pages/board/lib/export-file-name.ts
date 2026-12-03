const forbidden = new Set(["\\", "/", ":", "*", "?", '"', "<", ">", "|"]);

export function exportFileName(title: string) {
  const name = Array.from(title, (char) =>
    forbidden.has(char) || char.charCodeAt(0) < 32 ? " " : char,
  )
    .join("")
    .replace(/\s+/g, " ")
    .trim();
  return `${name || "Доска"}.png`;
}
