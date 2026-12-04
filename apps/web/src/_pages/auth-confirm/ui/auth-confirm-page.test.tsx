import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";

import { AuthConfirmPage } from "./auth-confirm-page";

const replace = vi.hoisted(() => vi.fn<(href: string) => void>());
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ replace }),
}));

const profile = { username: null, needsProfile: true };
const server = setupServer(
  http.post("*/api/auth/email-link/verify", () => HttpResponse.json(profile)),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterAll(() => server.close());
afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

it("переходит на /w после подтверждения почты нового пользователя", async () => {
  const fetch = globalThis.fetch;
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) =>
    fetch(new URL(input, window.location.origin), init),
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
  expect(client.getQueryData(["auth", "session"])).toEqual(profile);
  expect(window.location.hash).toBe("");
});
