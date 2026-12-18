import "reflect-metadata";
import { randomBytes } from "node:crypto";

import { Test } from "@nestjs/testing";
import { vi } from "vitest";

import { AppModule } from "../src/app.module.js";
import { Prisma } from "../src/generated/prisma/client.js";
import { AuthEmailQueue } from "../src/modules/auth/auth-email.queue.js";
import { hashAuthToken } from "../src/modules/auth/auth-token.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

export const appOrigin = "https://tabula.example.test";
export const boardId = "0b8f2f6c-3f8e-4c41-9a5e-6a3f1c2d4e5f";
export const ownerId = 1;
export const guestId = 2;

const token = randomBytes(32).toString("base64url");
export const sessionCookie = `tabula_access=${token}`;
// Вторая сессия всегда принадлежит гостю: нужна, когда на доске двое.
const guestToken = randomBytes(32).toString("base64url");
export const guestCookie = `tabula_access=${guestToken}`;
const guestHash = Buffer.from(hashAuthToken(guestToken));

export const userNames = new Map([
  [ownerId, "Никита"],
  [guestId, "Катя"],
]);

function userRecord(id: number) {
  return { id, username: userNames.get(id) ?? null };
}

export const workspaceId = "7c1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f";

type BoardRow = {
  id: string;
  workspace_id: string;
  title: string;
  created_by: number;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
  deleted_by: number | null;
};

// Подмножество условий Prisma, которое строит BoardsService для списка и корзины.
type BoardWhere = {
  workspace_id?: string;
  deleted_at?: null | { not: null };
  created_by?: number | { not: number };
  title?: { contains: string; mode: "insensitive" };
  updated_at?: { gte: Date };
};
type BoardOrder = Partial<Record<keyof BoardRow, "asc" | "desc">>;

function matchesBoard(row: BoardRow, where: BoardWhere) {
  if (
    where.workspace_id !== undefined &&
    row.workspace_id !== where.workspace_id
  )
    return false;
  if (where.deleted_at === null && row.deleted_at !== null) return false;
  if (where.deleted_at && row.deleted_at === null) return false;
  if (
    typeof where.created_by === "number" &&
    row.created_by !== where.created_by
  )
    return false;
  if (
    typeof where.created_by === "object" &&
    row.created_by === where.created_by.not
  )
    return false;
  if (where.title && !matchesLike(row.title, where.title.contains))
    return false;
  if (where.updated_at && row.updated_at < where.updated_at.gte) return false;
  return true;
}

function matchesLike(text: string, contains: string) {
  let pattern = "";
  for (let index = 0; index < contains.length; index += 1) {
    const char = contains[index]!;
    if (char === "%") pattern += ".*";
    else if (char === "_") pattern += ".";
    else {
      const literal = char === "\\" ? (contains[(index += 1)] ?? "") : char;
      pattern += literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(pattern, "isu").test(text);
}

function compareBoards(a: BoardRow, b: BoardRow, orderBy: BoardOrder[]) {
  for (const order of orderBy) {
    for (const [field, direction] of Object.entries(order)) {
      const left = a[field as keyof BoardRow];
      const right = b[field as keyof BoardRow];
      const sign = direction === "desc" ? -1 : 1;
      if (left instanceof Date && right instanceof Date) {
        if (left.getTime() !== right.getTime())
          return sign * (left.getTime() - right.getTime());
      } else if (left !== right) {
        return sign * String(left).localeCompare(String(right));
      }
    }
  }
  return 0;
}

export function mockDatabase(
  userId = ownerId,
  guestRole: "editor" | "viewer" | null = null,
) {
  const members = new Map<number, "owner" | "editor" | "viewer">([
    [ownerId, "owner"],
  ]);
  if (guestRole) {
    members.set(guestId, guestRole);
  }
  const findMember = ({
    where: { workspace_id_user_id: key },
  }: {
    where: { workspace_id_user_id: { workspace_id: string; user_id: number } };
  }) => {
    const role =
      key.workspace_id.toLowerCase() === workspaceId
        ? members.get(key.user_id)
        : undefined;
    return Promise.resolve(
      role
        ? {
            role,
            assigned_role: {
              permissions:
                role === "viewer"
                  ? []
                  : [{ permission_code: "workspace.board.create" }],
            },
          }
        : null,
    );
  };
  const boardMembers = new Map<string, "owner" | "editor" | "viewer">();
  const findBoardMember = ({
    where: { board_id_user_id: key },
  }: {
    where: { board_id_user_id: { board_id: string; user_id: number } };
  }) => {
    const role = boardMembers.get(`${key.board_id}:${key.user_id}`);
    return Promise.resolve(role ? { role } : null);
  };
  const boards = new Map<string, BoardRow>([
    [
      boardId,
      {
        id: boardId,
        workspace_id: workspaceId,
        title: "Мозговой штурм: онбординг",
        created_by: ownerId,
        created_at: new Date("2026-12-01T09:00:00.000Z"),
        updated_at: new Date("2026-12-06T10:24:00.000Z"),
        deleted_at: null,
        deleted_by: null,
      },
    ],
  ]);

  const findBoard = ({ where }: { where: { id: string } }) => {
    const row = boards.get(where.id);
    return Promise.resolve(row?.deleted_at === null ? row : null);
  };
  const findBoardById = ({ where }: { where: { id: string } }) =>
    Promise.resolve(boards.get(where.id) ?? null);
  const createBoard = ({
    data,
  }: {
    data: Pick<BoardRow, "id" | "workspace_id" | "title" | "created_by">;
  }) => {
    if (boards.has(data.id)) {
      return Promise.reject(uniqueViolation());
    }
    const row: BoardRow = {
      ...data,
      workspace_id: data.workspace_id.toLowerCase(),
      created_at: new Date("2026-12-07T12:00:00.000Z"),
      updated_at: new Date("2026-12-07T12:00:00.000Z"),
      deleted_at: null,
      deleted_by: null,
    };
    boards.set(row.id, row);
    return Promise.resolve(row);
  };
  const withPeople = (row: BoardRow) => ({
    ...row,
    creator: userRecord(row.created_by),
    deleter: row.deleted_by === null ? null : userRecord(row.deleted_by),
  });
  const findBoards = ({
    where,
    orderBy,
    take,
    cursor,
    skip = 0,
  }: {
    where: BoardWhere;
    orderBy: BoardOrder | BoardOrder[];
    take?: number;
    cursor?: { id: string };
    skip?: number;
  }) => {
    let rows = [...boards.values()]
      .filter((row) => matchesBoard(row, where))
      .sort((a, b) => compareBoards(a, b, [orderBy].flat()));
    if (cursor) {
      rows = rows.slice(rows.findIndex((row) => row.id === cursor.id) + skip);
    }
    return Promise.resolve(rows.slice(0, take).map(withPeople));
  };
  const updateBoard = ({
    where,
    data,
  }: {
    where: { id: string; workspace_id?: string; deleted_at?: null };
    data: Partial<Pick<BoardRow, "title" | "deleted_at" | "deleted_by">>;
  }) => {
    const current = boards.get(where.id);
    if (
      !current ||
      (where.workspace_id !== undefined &&
        current.workspace_id !== where.workspace_id) ||
      (where.deleted_at === null && current.deleted_at !== null)
    ) {
      return Promise.reject(notFound());
    }
    const row = { ...current, ...data };
    boards.set(row.id, row);
    return Promise.resolve(row);
  };
  const findSession = ({
    where,
  }: {
    where: { access_token_hash: Uint8Array };
  }) => {
    const id = guestHash.equals(where.access_token_hash) ? guestId : userId;
    return Promise.resolve({ user: userRecord(id) });
  };

  const deleteBoards = ({
    where,
  }: {
    where: { id: string; deleted_at: { not: null } };
  }) => {
    const row = boards.get(where.id);
    if (!row || row.deleted_at === null) return Promise.resolve({ count: 0 });
    boards.delete(row.id);
    return Promise.resolve({ count: 1 });
  };
  const client = {
    boards,
    members,
    boardMembers,
    workspaceMember: {
      findUnique: vi.fn<typeof findMember>(findMember),
    },
    boardMember: {
      findUnique: vi.fn<typeof findBoardMember>(findBoardMember),
    },
    board: {
      findFirst: vi.fn<typeof findBoard>(findBoard),
      findUnique: vi.fn<typeof findBoardById>(findBoardById),
      create: vi.fn<typeof createBoard>(createBoard),
      update: vi.fn<typeof updateBoard>(updateBoard),
      findMany: vi.fn<typeof findBoards>(findBoards),
      deleteMany: vi.fn<typeof deleteBoards>(deleteBoards),
    },
    session: {
      findUnique: vi.fn<typeof findSession>(findSession),
    },
  };
  return {
    ...client,
    $transaction: <T>(run: (tx: typeof client) => Promise<T>) => run(client),
  };
}

function notFound() {
  return new Prisma.PrismaClientKnownRequestError("Not found", {
    code: "P2025",
    clientVersion: "test",
  });
}

// Как Prisma при нарушении первичного ключа.
function uniqueViolation() {
  return new Prisma.PrismaClientKnownRequestError("Unique", {
    code: "P2002",
    clientVersion: "test",
  });
}

export async function setupBoardApp(database: ReturnType<typeof mockDatabase>) {
  vi.stubEnv("APP_URL", appOrigin);

  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(database)
    .overrideProvider(AuthEmailQueue)
    .useValue({ enqueue: vi.fn<AuthEmailQueue["enqueue"]>() })
    .compile();
  const app = module.createNestApplication({ logger: false });
  app.setGlobalPrefix("api");
  await app.listen(0, "127.0.0.1");
  const url = `${await app.getUrl()}/api`;

  return {
    url,
    origin: url.replace(/\/api$/, ""),
    get: <T>(token: abstract new (...args: never[]) => T) => app.get(token),
    close: () => app.close(),
  };
}
