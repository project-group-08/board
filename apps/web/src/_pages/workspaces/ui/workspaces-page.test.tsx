import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { WorkspacesPage } from "./workspaces-page";

it("показывает пустой список досок без повторной проверки сессии", () => {
  const fetch = vi.spyOn(globalThis, "fetch");

  render(<WorkspacesPage />);

  expect(screen.getByRole("heading", { name: "Доски" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Досок пока нет" })).toBeVisible();
  expect(fetch).not.toHaveBeenCalled();
});
