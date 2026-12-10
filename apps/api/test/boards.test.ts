import "reflect-metadata";
import { randomBytes } from "node:crypto";

import { Test } from "@nestjs/testing";
import { afterEach, expect, it, vi } from "vitest";

import { AppModule } from "../src/app.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

const accessToken = randomBytes(32).toString("base64url");
const workspaceId = "8aee5cc0-dedf-4ced-8f91-79c2fd3bbf34";
const boardId = "97c64a2d-c26a-4f4a-9bcb-68f822dd1a45";

function mockDatabase() {
  return {
    session: {
      findUnique: vi
        .fn<
          () => Promise<{
            user: { id: number; username: string; email: string };
          } | null>
        >()
        .mockResolvedValue({
          user: { id: 1, username: "Никита", email: "user@example.test" },
        }),
    },
    workspaceMember: {
      findUnique: vi
        .fn<
          () => Promise<{
            user_id: number;
            role: "owner" | "editor" | "viewer";
          } | null>
        >()
        .mockResolvedValue({ user_id: 1, role: "owner" }),
    },
    board: {
      findMany: vi
        .fn<
          () => Promise<
            {
              id: string;
              name: string;
              updated_at: Date;
              deleted_at: Date | null;
            }[]
          >
        >()
        .mockResolvedValue([]),
      updateMany: vi
        .fn<() => Promise<{ count: number }>>()
        .mockResolvedValue({ count: 1 }),
    },
  };
}

async function setup(database: ReturnType<typeof mockDatabase>) {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(database)
    .compile();

  const app = module.createNestApplication({ logger: false });
  app.setGlobalPrefix("api");
  await app.listen(0, "127.0.0.1");
  const url = await app.getUrl();

  return {
    close: () => app.close(),
    request: (path: string, method: string, cookie = true) =>
      fetch(`${url}/api${path}`, {
        method,
        headers: cookie ? { Cookie: `tabula_access=${accessToken}` } : {},
      }),
  };
}

let app: Awaited<ReturnType<typeof setup>> | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

it("возвращает только доски из корзины участнику workspace", async () => {
  const database = mockDatabase();
  const deletedAt = new Date("2026-12-09T10:00:00.000Z");
  const updatedAt = new Date("2026-12-09T09:00:00.000Z");
  database.board.findMany.mockResolvedValue([
    {
      id: boardId,
      name: "Архивная доска",
      updated_at: updatedAt,
      deleted_at: deletedAt,
    },
  ]);
  app = await setup(database);

  const response = await app.request(
    `/workspaces/${workspaceId}/boards/trash`,
    "GET",
  );

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    boards: [
      {
        id: boardId,
        title: "Архивная доска",
        updatedAt: updatedAt.toISOString(),
        deletedAt: deletedAt.toISOString(),
      },
    ],
  });
  expect(database.board.findMany).toHaveBeenCalledWith({
    where: { workspace_id: workspaceId, deleted_at: { not: null } },
    orderBy: { deleted_at: "desc" },
    select: {
      id: true,
      name: true,
      updated_at: true,
      deleted_at: true,
    },
  });
});

it("не возвращает корзину пользователю без членства в workspace", async () => {
  const database = mockDatabase();
  database.workspaceMember.findUnique.mockResolvedValue(null);
  app = await setup(database);

  const response = await app.request(
    `/workspaces/${workspaceId}/boards/trash`,
    "GET",
  );

  expect(response.status).toBe(404);
  expect(database.board.findMany).not.toHaveBeenCalled();
});

it("требует access-сессию для просмотра корзины", async () => {
  const database = mockDatabase();
  app = await setup(database);

  const response = await app.request(
    `/workspaces/${workspaceId}/boards/trash`,
    "GET",
    false,
  );

  expect(response.status).toBe(401);
  expect(database.workspaceMember.findUnique).not.toHaveBeenCalled();
});

it("мягко удаляет доску для владельца и возвращает 204", async () => {
  const database = mockDatabase();
  app = await setup(database);

  const response = await app.request(
    `/workspaces/${workspaceId}/boards/${boardId}`,
    "DELETE",
  );

  expect(response.status).toBe(204);
  expect(database.board.updateMany).toHaveBeenCalledWith({
    where: {
      id: boardId,
      workspace_id: workspaceId,
      deleted_at: null,
      workspace: {
        is: {
          members: {
            some: { user_id: 1, role: { in: ["owner", "editor"] } },
          },
        },
      },
    },
    data: {
      deleted_at: expect.any(Date),
      updated_at: expect.any(Date),
    },
  });
});

it("запрещает viewer удалять доску", async () => {
  const database = mockDatabase();
  database.board.updateMany.mockResolvedValue({ count: 0 });
  database.workspaceMember.findUnique.mockResolvedValue({
    user_id: 1,
    role: "viewer",
  });
  app = await setup(database);

  const response = await app.request(
    `/workspaces/${workspaceId}/boards/${boardId}`,
    "DELETE",
  );

  expect(response.status).toBe(403);
  expect(database.board.updateMany).toHaveBeenCalledTimes(1);
});

it("возвращает 404 для удаления доски из неизвестного workspace", async () => {
  const database = mockDatabase();
  database.board.updateMany.mockResolvedValue({ count: 0 });
  database.workspaceMember.findUnique.mockResolvedValue(null);
  app = await setup(database);

  const response = await app.request(
    `/workspaces/${workspaceId}/boards/${boardId}`,
    "DELETE",
  );

  expect(response.status).toBe(404);
});

it("возвращает 404, если доска отсутствует в workspace владельца", async () => {
  const database = mockDatabase();
  database.board.updateMany.mockResolvedValue({ count: 0 });
  app = await setup(database);

  const response = await app.request(
    `/workspaces/${workspaceId}/boards/${boardId}`,
    "DELETE",
  );

  expect(response.status).toBe(404);
});
