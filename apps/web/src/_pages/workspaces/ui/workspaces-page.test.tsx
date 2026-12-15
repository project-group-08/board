import type { GetWorkspacesResponse } from "@tabula/contracts/http/workspaces";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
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

import { authSessionQueryOptions } from "@/shared/api";

import { WorkspacesPage } from "./workspaces-page";
import story from "./workspaces-page.stories";

const profile = {
  username: "Никита",
  email: "nikita@example.com",
  needsProfile: false,
};
const team = {
  id: "8aee5cc0-dedf-4ced-8f91-79c2fd3bbf34",
  name: "Проектная группа",
  memberCount: 8,
  personal: false,
};
const design = {
  id: "97c64a2d-c26a-4f4a-9bcb-68f822dd1a45",
  name: "Команда дизайна",
  memberCount: 2,
  personal: false,
};
const server = setupServer(
  http.get("*/api/workspaces", () =>
    HttpResponse.json({
      workspaces: [team, design],
    } satisfies GetWorkspacesResponse),
  ),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => {
  const fetch = globalThis.fetch;
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) =>
    fetch(new URL(input, window.location.origin), init),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  server.resetHandlers();
});
afterAll(() => server.close());

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(authSessionQueryOptions().queryKey, profile);
  render(
    <QueryClientProvider client={client}>
      <WorkspacesPage />
    </QueryClientProvider>,
  );
  return client;
}

it("показывает список пространств и переключает выбранное", async () => {
  renderPage();
  const user = userEvent.setup();
  const trigger = await screen.findByRole("button", {
    name: "Проектная группа 8 участников",
  });
  expect(screen.getByText(profile.email)).toBeVisible();
  expect(screen.getByRole("heading", { name: "Досок пока нет" })).toBeVisible();
  await user.click(trigger);
  await user.click(
    await screen.findByRole("menuitemradio", {
      name: "Команда дизайна 2 участника",
    }),
  );
  expect(
    screen.getByRole("button", { name: "Команда дизайна 2 участника" }),
  ).toBeVisible();
});

it("создаёт первое пространство по введённому названию и выбирает его", async () => {
  const created = { ...design, memberCount: 1 };
  let workspaces: GetWorkspacesResponse["workspaces"] = [];
  const create = vi.fn<(body: unknown) => void>();
  server.use(
    http.get("*/api/workspaces", () => HttpResponse.json({ workspaces })),
    http.post("*/api/workspaces", async ({ request }) => {
      create(await request.json());
      workspaces = [created];
      return HttpResponse.json(
        { id: created.id, name: created.name },
        { status: 201 },
      );
    }),
  );
  renderPage();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", { name: "Создать пространство" }),
  );
  const dialog = within(
    screen.getByRole("dialog", { name: "Новое пространство" }),
  );
  await user.type(
    dialog.getByRole("textbox", { name: "Название" }),
    " Команда дизайна ",
  );
  await user.click(dialog.getByRole("button", { name: "Создать" }));

  expect(
    await screen.findByRole("button", { name: "Команда дизайна 1 участник" }),
  ).toBeVisible();
  expect(create).toHaveBeenCalledExactlyOnceWith({ name: "Команда дизайна" });
});

it("выбирает сохранённое пространство, даже если список не перечитался", async () => {
  let created = false;
  server.use(
    http.get("*/api/workspaces", () =>
      created
        ? new HttpResponse(null, { status: 500 })
        : HttpResponse.json({ workspaces: [] }),
    ),
    http.post("*/api/workspaces", () => {
      created = true;
      return HttpResponse.json(
        { id: design.id, name: "Название с сервера" },
        { status: 201 },
      );
    }),
  );
  renderPage();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", { name: "Создать пространство" }),
  );
  const dialog = within(
    screen.getByRole("dialog", { name: "Новое пространство" }),
  );
  await user.type(
    dialog.getByRole("textbox", { name: "Название" }),
    design.name,
  );
  await user.click(dialog.getByRole("button", { name: "Создать" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Не удалось загрузить пространства",
  );
  expect(
    screen.getByRole("button", { name: "Название с сервера 1 участник" }),
  ).toBeVisible();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("в Storybook создаёт пространство без запроса к API", async () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  const Example = story.component;
  render(<Example />);

  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", {
      name: "Проектная группа 8 участников",
    }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: "Создать пространство" }),
  );
  const dialog = within(
    screen.getByRole("dialog", { name: "Новое пространство" }),
  );
  await user.type(
    dialog.getByRole("textbox", { name: "Название" }),
    design.name,
  );
  await user.click(dialog.getByRole("button", { name: "Создать" }));

  expect(
    await screen.findByRole("button", { name: "Команда дизайна 1 участник" }),
  ).toBeVisible();
  expect(fetch).not.toHaveBeenCalled();
});

it("предлагает заново загрузить пространства после ошибки API", async () => {
  server.use(
    http.get(
      "*/api/workspaces",
      () => new HttpResponse(null, { status: 500 }),
      { once: true },
    ),
  );
  renderPage();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Не удалось загрузить пространства",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Попробовать снова" }),
  );

  expect(
    await screen.findByRole("button", {
      name: "Проектная группа 8 участников",
    }),
  ).toBeVisible();
});

it("сохраняет введённое название после ошибки создания", async () => {
  const create = vi.fn<() => Response>(
    () => new HttpResponse(null, { status: 500 }),
  );
  server.use(http.post("*/api/workspaces", create));
  renderPage();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", {
      name: "Проектная группа 8 участников",
    }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: "Создать пространство" }),
  );
  const dialog = within(
    screen.getByRole("dialog", { name: "Новое пространство" }),
  );
  const submit = dialog.getByRole("button", { name: "Создать" });
  await user.click(submit);
  expect(
    await dialog.findByText("Введите название до 255 символов"),
  ).toBeVisible();
  expect(create).not.toHaveBeenCalled();

  const name = dialog.getByRole("textbox", { name: "Название" });
  await user.type(name, design.name);
  await user.click(submit);
  expect(await dialog.findByRole("alert")).toHaveTextContent(
    "Не удалось создать пространство",
  );
  expect(name).toHaveValue(design.name);
});

it("отправляет один запрос при двух быстрых отправках формы", async () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  server.use(
    http.post(
      "*/api/workspaces",
      () => new HttpResponse(null, { status: 500 }),
    ),
  );
  renderPage();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", {
      name: "Проектная группа 8 участников",
    }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: "Создать пространство" }),
  );
  const input = screen.getByRole<HTMLInputElement>("textbox", {
    name: "Название",
  });
  await user.type(input, design.name);
  const form = input.form;
  if (!form) throw new Error("Поле названия должно быть в форме");

  await act(async () => {
    fireEvent.submit(form);
    fireEvent.submit(form);
  });

  const posts = fetch.mock.calls.filter(
    ([, options]) => options?.method === "POST",
  );
  expect(posts).toHaveLength(1);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Не удалось создать пространство",
  );
});

it("повторяет загрузку пространств после обновления истёкшей сессии", async () => {
  const refresh = vi.fn<() => Response>(
    () => new HttpResponse(null, { status: 204 }),
  );
  server.use(
    http.get(
      "*/api/workspaces",
      () => new HttpResponse(null, { status: 401 }),
      { once: true },
    ),
    http.get(
      "*/api/auth/session",
      () => new HttpResponse(null, { status: 401 }),
    ),
    http.post("*/api/auth/refresh", refresh),
  );
  renderPage();

  expect(
    await screen.findByRole("button", {
      name: "Проектная группа 8 участников",
    }),
  ).toBeVisible();
  expect(refresh).toHaveBeenCalledOnce();
});

it("не сохраняет список и выбор предыдущего пользователя при смене аккаунта", async () => {
  const client = renderPage();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", {
      name: "Проектная группа 8 участников",
    }),
  );
  await user.click(
    await screen.findByRole("menuitemradio", {
      name: "Команда дизайна 2 участника",
    }),
  );
  server.use(
    http.get("*/api/workspaces", () =>
      HttpResponse.json({ workspaces: [team] }),
    ),
  );
  act(() => {
    client.setQueryData(authSessionQueryOptions().queryKey, {
      ...profile,
      email: "other@example.com",
    });
  });

  expect(
    await screen.findByRole("button", {
      name: "Проектная группа 8 участников",
    }),
  ).toBeVisible();
  expect(screen.queryByText("Команда дизайна")).not.toBeInTheDocument();
});
