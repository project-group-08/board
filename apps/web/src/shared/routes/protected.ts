export const defaultProtectedPath = "/w";

// Добавляем только существующие маршруты (app), не разрешаем весь префикс /w.
const protectedPathnames: ReadonlySet<string> = new Set([defaultProtectedPath]);

export function isProtectedPathname(pathname: unknown): pathname is string {
  return typeof pathname === "string" && protectedPathnames.has(pathname);
}
