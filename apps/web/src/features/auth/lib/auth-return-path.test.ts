import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { consumeAuthReturnPath, saveAuthReturnPath } from "./auth-return-path";

const storageKey = "tabula:auth-return-path";

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

it("сохраняет проверенный путь на 30 минут и забирает однократно", () => {
  const now = Date.now();
  vi.spyOn(Date, "now").mockReturnValue(now);
  saveAuthReturnPath("/w");
  expect(JSON.parse(window.localStorage.getItem(storageKey) ?? "{}")).toEqual({
    pathname: "/w",
    savedAt: now,
  });
  vi.spyOn(Date, "now").mockReturnValue(now + 30 * 60 * 1000 - 1);
  expect(consumeAuthReturnPath()).toBe("/w");
  expect(window.localStorage.getItem(storageKey)).toBeNull();
});

it.each([
  "https://example.com/w",
  "//example.com",
  "\\\\example.com",
  "/\\example.com",
  "javascript:alert(1)",
  "/w?next=https://example.com",
  "/w#secret",
  "/w/../auth/confirm",
  "/w/anything",
  "/w/",
  "/%77",
  "/w%2f",
  "/w\n",
  " /w",
  "/",
  "/auth/confirm",
  "/b/board-id",
  "",
  "w",
])("не сохраняет небезопасный, публичный или неизвестный адрес %j", (path) => {
  saveAuthReturnPath(path);
  expect(window.localStorage.getItem(storageKey)).toBeNull();
  expect(consumeAuthReturnPath()).toBe("/w");
});

it.each([
  { pathname: "//example.com", savedAt: Date.now() },
  { pathname: "/w?secret=value", savedAt: Date.now() },
  { pathname: "/b/board-id", savedAt: Date.now() },
  { pathname: "/w/deleted", savedAt: Date.now() },
  { pathname: "/w" },
  { pathname: "/w", savedAt: "yesterday" },
  null,
  [],
  "broken",
])("отбрасывает подменённую запись %j", (entry) => {
  window.localStorage.setItem(storageKey, JSON.stringify(entry));
  expect(consumeAuthReturnPath()).toBe("/w");
  expect(window.localStorage.getItem(storageKey)).toBeNull();
});

it.each([30 * 60 * 1000, 31 * 60 * 1000, -1])(
  "отбрасывает просроченную запись или дату из будущего (возраст %i)",
  (age) => {
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now);
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        pathname: "/w",
        savedAt: now - age,
      }),
    );
    expect(consumeAuthReturnPath()).toBe("/w");
    expect(window.localStorage.getItem(storageKey)).toBeNull();
  },
);

it("использует /w для отсутствующей или сломанной записи", () => {
  expect(consumeAuthReturnPath()).toBe("/w");
  window.localStorage.setItem(storageKey, "{broken");
  expect(consumeAuthReturnPath()).toBe("/w");
  expect(window.localStorage.getItem(storageKey)).toBeNull();
});

it("не ломает вход, если само свойство localStorage недоступно", () => {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Недоступно", "SecurityError");
  });
  expect(() => saveAuthReturnPath("/w")).not.toThrow();
  expect(consumeAuthReturnPath()).toBe("/w");
});

it.each(["getItem", "setItem", "removeItem"] as const)(
  "не ломает вход при отказе операции %s",
  (method) => {
    vi.spyOn(Storage.prototype, method).mockImplementation(() => {
      throw new DOMException("Недоступно", "SecurityError");
    });
    expect(() => saveAuthReturnPath("/w")).not.toThrow();
    expect(consumeAuthReturnPath()).toBe("/w");
  },
);
