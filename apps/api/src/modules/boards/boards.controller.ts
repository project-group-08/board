import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from "@nestjs/swagger";
import {
  CreateBoardResponseSchema,
  CreateBoardSchema,
  type CreateBoard,
  WorkspaceBoardsResponseSchema,
  WorkspaceBoardTrashSchema,
} from "@tabula/contracts/http/boards";

import { ApiErrorResponse } from "../../common/api-error-response.decorator.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { ACCESS_COOKIE } from "../auth/session-cookies.js";
import { type SessionUser } from "../auth/session-request.js";
import { SessionGuard } from "../auth/session.guard.js";
import { BoardsService } from "./boards.service.js";

@Controller("workspaces/:workspaceId/boards")
@UseGuards(SessionGuard)
@ApiCookieAuth(ACCESS_COOKIE)
@ApiParam({
  name: "workspaceId",
  schema: { type: "string", format: "uuid" },
})
@ApiErrorResponse(HttpStatus.UNAUTHORIZED, "Требуется активная сессия")
export class BoardsController {
  constructor(@Inject(BoardsService) private readonly service: BoardsService) {}

  @Post()
  @ApiOperation({ summary: "Создать доску в пространстве" })
  @ApiCreatedResponse({ standardSchema: CreateBoardResponseSchema })
  @ApiErrorResponse(
    HttpStatus.BAD_REQUEST,
    "Некорректный UUID или название доски",
  )
  @ApiErrorResponse(HttpStatus.FORBIDDEN, "Нет прав на создание доски")
  @ApiErrorResponse(HttpStatus.NOT_FOUND, "Пространство недоступно")
  createBoard(
    @CurrentUser() user: SessionUser,
    @Param("workspaceId", ParseUUIDPipe) workspaceId: string,
    @Body({
      schema: CreateBoardSchema,
      pipes: [StandardSchemaValidationPipe],
    })
    body: CreateBoard,
  ) {
    return this.service.createBoard(body.name, user.id, workspaceId);
  }

  @Get()
  @ApiOperation({ summary: "Получить активные доски пространства" })
  @ApiOkResponse({ standardSchema: WorkspaceBoardsResponseSchema })
  @ApiErrorResponse(HttpStatus.BAD_REQUEST, "Некорректный UUID пространства")
  @ApiErrorResponse(HttpStatus.NOT_FOUND, "Пространство недоступно")
  getWorkspaceBoards(
    @CurrentUser() user: SessionUser,
    @Param("workspaceId", ParseUUIDPipe) workspaceId: string,
  ) {
    return this.service.getWorkspaceBoards(workspaceId, user.id);
  }

  @Get("trash")
  @ApiOperation({ summary: "Получить доски из корзины пространства" })
  @ApiOkResponse({ standardSchema: WorkspaceBoardTrashSchema })
  @ApiErrorResponse(HttpStatus.BAD_REQUEST, "Некорректный UUID пространства")
  @ApiErrorResponse(HttpStatus.NOT_FOUND, "Пространство недоступно")
  getWorkspaceBoardTrash(
    @CurrentUser() user: SessionUser,
    @Param("workspaceId", ParseUUIDPipe) workspaceId: string,
  ) {
    return this.service.getWorkspaceBoardTrash(workspaceId, user.id);
  }

  @Delete(":boardId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Переместить доску в корзину" })
  @ApiParam({ name: "boardId", schema: { type: "string", format: "uuid" } })
  @ApiNoContentResponse({ description: "Доска перемещена в корзину" })
  @ApiErrorResponse(
    HttpStatus.BAD_REQUEST,
    "Некорректный UUID пространства или доски",
  )
  @ApiErrorResponse(HttpStatus.FORBIDDEN, "Удаление запрещено для наблюдателя")
  @ApiErrorResponse(HttpStatus.NOT_FOUND, "Пространство или доска недоступны")
  deleteBoard(
    @CurrentUser() user: SessionUser,
    @Param("workspaceId", ParseUUIDPipe) workspaceId: string,
    @Param("boardId", ParseUUIDPipe) boardId: string,
  ) {
    return this.service.deleteBoard(workspaceId, boardId, user.id);
  }
}
