import {
  CreateBoardResponseSchema,
  WorkspaceBoardsResponseSchema,
} from "@tabula/contracts/http/boards";
import { HttpErrorResponseSchema } from "@tabula/contracts/http/errors";
import { WorkspaceMutationResponseSchema } from "@tabula/contracts/http/workspaces";
import { expect, it } from "vitest";

const workspaceId = "34ed1738-6554-4221-964b-d3182149419a";
const boardId = "38bde877-7959-453a-a8fe-4fd66023c331";
const timestamp = "2026-12-17T09:00:00.000Z";
const workspace = {
  id: workspaceId,
  name: "Проекты",
  created_by: 1,
  created_at: timestamp,
  updated_at: timestamp,
};
const createdBoard = {
  ...workspace,
  id: boardId,
  workspace_id: workspaceId,
  name: "План",
  deleted_at: null,
};
const listedBoard = { id: boardId, title: "План", updatedAt: timestamp };

it.each([
  {
    name: "пространство после создания или обновления",
    schema: WorkspaceMutationResponseSchema,
    valid: workspace,
    invalid: { ...workspace, updated_at: "2026-12-17" },
  },
  {
    name: "созданная доска",
    schema: CreateBoardResponseSchema,
    valid: createdBoard,
    invalid: { ...createdBoard, workspace_id: "invalid" },
  },
  {
    name: "список активных досок",
    schema: WorkspaceBoardsResponseSchema,
    valid: { boards: [listedBoard] },
    invalid: { boards: [{ ...listedBoard, title: 1 }] },
  },
  {
    name: "ошибка без поля error",
    schema: HttpErrorResponseSchema,
    valid: {
      statusCode: 429,
      message: "Подождите перед повторной отправкой ссылки",
    },
    invalid: {
      statusCode: "429",
      message: "Подождите перед повторной отправкой ссылки",
    },
  },
  {
    name: "ошибка валидации",
    schema: HttpErrorResponseSchema,
    valid: {
      statusCode: 400,
      message: ["Некорректный адрес почты"],
      error: "Bad Request",
    },
    invalid: { statusCode: 400, message: [1], error: "Bad Request" },
  },
])("проверяет контракт ответа — $name", ({ schema, valid, invalid }) => {
  expect(schema.parse(valid)).toEqual(valid);
  expect(schema.safeParse(invalid).success).toBe(false);
});
