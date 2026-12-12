// @vitest-environment node
// В jsdom FormData с файлом не доходит до fetch Node целым: проверяем в среде Node.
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

import { createBoard, readBoard, renameBoard } from "./boards";
import { uploadBoardFile } from "./files";
import { ApiRequestError } from "./http";

const boardId = "0b8f2f6c-3f8e-4c41-9a5e-6a3f1c2d4e5f";
const board = {
  id: boardId,
  workspaceId: "7c1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f",
  title: "Ретро",
  role: "editor",
  updatedAt: "2026-12-07T10:00:00.000Z",
};

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterAll(() => server.close());
beforeEach(() => {
  const fetch = globalThis.fetch;
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) =>
    fetch(new URL(input, "http://localhost"), init),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  server.resetHandlers();
});

it("обновляет сессию на 401 и повторяет запрос", async () => {
  let fresh = false;
  server.use(
    http.get(`*/api/boards/${boardId}`, () =>
      fresh
        ? HttpResponse.json(board)
        : new HttpResponse(null, { status: 401 }),
    ),
    http.get(
      "*/api/auth/session",
      () => new HttpResponse(null, { status: 401 }),
    ),
    http.post("*/api/auth/refresh", () => {
      fresh = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await expect(readBoard(boardId)).resolves.toEqual(board);
});

it("оставляет 401, если сессию обновить не вышло", async () => {
  server.use(
    http.get(
      `*/api/boards/${boardId}`,
      () => new HttpResponse(null, { status: 401 }),
    ),
    http.get(
      "*/api/auth/session",
      () => new HttpResponse(null, { status: 401 }),
    ),
    http.post(
      "*/api/auth/refresh",
      () => new HttpResponse(null, { status: 401 }),
    ),
  );

  await expect(readBoard(boardId)).rejects.toMatchObject({ status: 401 });
  await expect(readBoard(boardId)).rejects.toBeInstanceOf(ApiRequestError);
});

it("отдаёт статус ответа в ошибке", async () => {
  server.use(
    http.get(`*/api/boards/${boardId}`, () =>
      HttpResponse.json({ message: "Forbidden" }, { status: 403 }),
    ),
  );

  const error = await readBoard(boardId).catch((reason: unknown) => reason);

  expect(error).toBeInstanceOf(ApiRequestError);
  expect(error).toMatchObject({ status: 403 });
});

it("создаёт доску в пространстве", async () => {
  server.use(
    http.post(
      `*/api/workspaces/${board.workspaceId}/boards`,
      async ({ request }) => {
        const body = (await request.json()) as { id: string; title: string };
        return HttpResponse.json({ ...board, ...body }, { status: 201 });
      },
    ),
  );

  await expect(
    createBoard(board.workspaceId, { id: boardId, title: "План" }),
  ).resolves.toMatchObject({ id: boardId, title: "План" });
});

it("переименовывает доску JSON-запросом", async () => {
  server.use(
    http.patch(`*/api/boards/${boardId}`, async ({ request }) => {
      expect(request.headers.get("Content-Type")).toBe("application/json");
      const { title } = (await request.json()) as { title: string };
      return HttpResponse.json({ ...board, title });
    }),
  );

  await expect(renameBoard(boardId, { title: "План" })).resolves.toMatchObject({
    title: "План",
  });
});

it("загружает файл полем file и возвращает его адрес", async () => {
  const file = new File(["png"], "Схема.png", { type: "image/png" });
  server.use(
    http.post(`*/api/boards/${boardId}/files`, async ({ request }) => {
      const sent = (await request.formData()).get("file");
      expect(sent).toBeInstanceOf(File);
      expect((sent as File).name).toBe("Схема.png");
      return HttpResponse.json(
        {
          id: "9a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
          boardId,
          kind: "image",
          mime: "image/png",
          size: 3,
          name: "Схема.png",
          url: `/api/boards/${boardId}/files/9a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d`,
          createdAt: "2026-12-07T10:00:00.000Z",
        },
        { status: 201 },
      );
    }),
  );

  await expect(uploadBoardFile(boardId, file)).resolves.toMatchObject({
    url: expect.stringContaining("/files/"),
  });
});
