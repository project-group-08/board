import type { AuthSession } from "@tabula/contracts/http/auth";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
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

import { saveAuthReturnPath } from "@/features/auth";
import { authSessionQueryOptions } from "@/shared/api";

import { AuthConfirmPage } from "./auth-confirm-page";

const replace = vi.hoisted(() => vi.fn<(href: string) => void>());
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ replace }),
}));

const profile = {
  username: null,
  needsProfile: true,
  email: "new@example.com",
} satisfies AuthSession;
const server = setupServer(
  http.post("*/api/auth/email-link/verify", () => HttpResponse.json(profile)),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterAll(() => server.close());
beforeEach(() => {
  const fetch = globalThis.fetch;
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) =>
    fetch(new URL(input, window.location.origin), init),
  );
  window.localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
  replace.mockClear();
  server.resetHandlers();
});

it("переходит на /w после подтверждения почты нового пользователя", async () => {
  window.history.replaceState(
    null,
    "",
    `/auth/confirm#token=${"A".repeat(43)}`,
  );
  const client = new QueryClient();

  render(
    <QueryClientProvider client={client}>
      <AuthConfirmPage />
    </QueryClientProvider>,
  );

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/w"));
  expect(client.getQueryData(authSessionQueryOptions().queryKey)).toEqual(
    profile,
  );
  expect(window.location.hash).toBe("");
});

it.each(["saved", "unsafe", "expired", "unavailable"])(
  "подтверждает вход без Guard с адресом возврата %s",
  async (kind) => {
    saveAuthReturnPath("/w");
    if (kind === "unsafe" || kind === "expired") {
      window.localStorage.setItem(
        "tabula:auth-return-path",
        JSON.stringify({
          pathname: kind === "unsafe" ? "//example.com" : "/w",
          savedAt: Date.now() - (kind === "expired" ? 30 * 60 * 1000 : 0),
        }),
      );
    }
    if (kind === "unavailable") {
      vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
        throw new DOMException("Недоступно", "SecurityError");
      });
    }
    server.use(
      http.get("*/api/auth/session", () => {
        throw new Error("Публичный маршрут не должен проверять сессию");
      }),
    );
    window.history.replaceState(
      null,
      "",
      `/auth/confirm#token=${"A".repeat(43)}`,
    );
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        <AuthConfirmPage />
      </QueryClientProvider>,
    );

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/w"));
    expect(client.getQueryData(authSessionQueryOptions().queryKey)).toEqual(
      profile,
    );
    expect(replace).not.toHaveBeenCalledWith("/?auth=login");
  },
);

it("не теряет адрес возврата при неудачном подтверждении", async () => {
  saveAuthReturnPath("/w");
  const saved = window.localStorage.getItem("tabula:auth-return-path");
  server.use(
    http.post(
      "*/api/auth/email-link/verify",
      () => new HttpResponse(null, { status: 401 }),
    ),
  );
  window.history.replaceState(
    null,
    "",
    `/auth/confirm#token=${"A".repeat(43)}`,
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthConfirmPage />
    </QueryClientProvider>,
  );

  expect(
    await screen.findByRole("heading", { name: "Ссылка недействительна" }),
  ).toBeVisible();
  expect(window.localStorage.getItem("tabula:auth-return-path")).toBe(saved);
  expect(replace).not.toHaveBeenCalled();
});
