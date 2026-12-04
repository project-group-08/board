import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from "vitest";

import { WorkspacesPage } from "./workspaces-page";

const replace = vi.hoisted(() => vi.fn<(href: string) => void>());
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ replace }),
}));

const server = setupServer(
  http.get("*/api/auth/session", () =>
    HttpResponse.json({ username: null, needsProfile: true }),
  ),
  http.patch("*/api/auth/profile", () =>
    HttpResponse.json({ username: "Никита", needsProfile: false }),
  ),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterAll(() => server.close());
beforeEach(() => {
  const fetch = globalThis.fetch;
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) =>
    fetch(new URL(input, window.location.origin), init),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  server.resetHandlers();
  replace.mockClear();
});

it("оставляет ввод имени открытым после Escape до сохранения", async () => {
  const user = userEvent.setup();

  render(
    <QueryClientProvider client={new QueryClient()}>
      <WorkspacesPage />
    </QueryClientProvider>,
  );

  const name = await screen.findByRole("textbox", { name: "Имя" });
  await waitFor(() => expect(name).toHaveFocus());
  await user.type(name, "Никита");
  await user.keyboard("{Escape}");
  expect(replace).not.toHaveBeenCalled();
  expect(name).toBeVisible();
  expect(name).toHaveValue("Никита");
  expect(name).toHaveFocus();

  await user.click(screen.getByRole("button", { name: "Продолжить" }));

  expect(
    await screen.findByRole("heading", { name: "Рабочее пространство" }),
  ).toBeVisible();
  expect(screen.getByText("Никита")).toBeVisible();
});

it("возвращает ко входу, если сессия закончилась при сохранении имени", async () => {
  let sessionExpired = false;
  server.use(
    http.get("*/api/auth/session", () =>
      sessionExpired
        ? new HttpResponse(null, { status: 401 })
        : HttpResponse.json({ username: null, needsProfile: true }),
    ),
    http.patch("*/api/auth/profile", () => {
      sessionExpired = true;
      return new HttpResponse(null, { status: 401 });
    }),
    http.post(
      "*/api/auth/refresh",
      () => new HttpResponse(null, { status: 401 }),
    ),
  );
  const user = userEvent.setup();

  render(
    <QueryClientProvider client={new QueryClient()}>
      <WorkspacesPage />
    </QueryClientProvider>,
  );

  await user.type(
    await screen.findByRole("textbox", { name: "Имя" }),
    "Никита",
  );
  await user.click(screen.getByRole("button", { name: "Продолжить" }));
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/?auth=login"));
});
