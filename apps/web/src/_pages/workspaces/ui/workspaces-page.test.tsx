import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { authSessionQueryOptions } from "@/shared/api";

import { WorkspacesPage } from "./workspaces-page";

it("отображает общий профиль и подписывается на его изменения без запроса", async () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  const client = new QueryClient();
  client.setQueryData(authSessionQueryOptions().queryKey, {
    username: "Никита",
    needsProfile: false,
    email: "nikita@example.com",
  });

  render(
    <QueryClientProvider client={client}>
      <WorkspacesPage />
    </QueryClientProvider>,
  );

  expect(screen.getByText("Никита")).toBeVisible();
  act(() => {
    client.setQueryData(authSessionQueryOptions().queryKey, {
      username: "Новое имя",
      needsProfile: false,
      email: "new@example.com",
    });
  });
  expect(await screen.findByText("Новое имя")).toBeVisible();
  expect(fetch).not.toHaveBeenCalled();
});
