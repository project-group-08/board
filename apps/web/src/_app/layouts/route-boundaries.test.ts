import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { expect, it } from "vitest";

import { isProtectedPathname } from "@/shared/routes";

const app = resolve("app");

it("подключает Guard только через layout защищённой группы", () => {
  expect(readFileSync(resolve(app, "(app)/layout.tsx"), "utf8")).toContain(
    "ProtectedLayout as default",
  );
  expect(
    readFileSync(resolve("src/_app/layouts/root-layout.tsx"), "utf8"),
  ).not.toMatch(/ProtectedLayout|AuthGuard/);
  const publicPages = [
    "(marketing)/page.tsx",
    "(auth)/auth/confirm/page.tsx",
    "b/[boardId]/page.tsx",
  ];
  for (const page of publicPages) {
    expect(existsSync(resolve(app, page))).toBe(true);
    const segments = page.split("/");
    segments.pop();
    const layouts = Array.from({ length: segments.length + 1 }, (_, depth) => {
      const path = [...segments.slice(0, depth), "layout.tsx"].join("/");
      return resolve(app, path);
    }).filter((layout) => existsSync(layout));
    for (const layout of layouts) {
      expect(readFileSync(layout, "utf8")).not.toMatch(
        /ProtectedLayout|AuthGuard/,
      );
    }
  }
});

it("согласует список возврата с существующими статическими защищёнными страницами", () => {
  const pages = readdirSync(resolve(app, "(app)"), { recursive: true })
    .filter((entry) => typeof entry === "string")
    .map((entry) => entry.replaceAll("\\", "/"))
    .filter((entry) => entry.endsWith("/page.tsx"));
  expect(pages).toEqual(["w/page.tsx"]);
  for (const page of pages) {
    expect(isProtectedPathname(`/${page.slice(0, -"/page.tsx".length)}`)).toBe(
      true,
    );
  }
  expect(isProtectedPathname("/auth/confirm")).toBe(false);
  expect(isProtectedPathname("/b/board-id")).toBe(false);
});
