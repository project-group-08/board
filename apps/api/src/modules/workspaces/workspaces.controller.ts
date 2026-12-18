import {
  Body,
  Controller,
  Inject,
  Post,
  Patch,
  Get,
  StandardSchemaValidationPipe,
  UseGuards,
  Param,
  ParseUUIDPipe,
  Delete,
  HttpStatus,
  HttpCode,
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
  CreateWorkspaceSchema,
  EditWorkspaceSchema,
  type EditWorkspace,
  type CreateWorkspace,
  WorkspaceMembersResponseSchema,
  GetWorkspacesResponseSchema,
  WorkspaceMutationResponseSchema,
} from "@tabula/contracts/http/workspaces";

import { ApiErrorResponse } from "../../common/api-error-response.decorator.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { ACCESS_COOKIE } from "../auth/session-cookies.js";
import { type SessionUser } from "../auth/session-request.js";
import { SessionGuard } from "../auth/session.guard.js";
import { WorkspacesService } from "./workspaces.service.js";

@Controller("workspaces")
@UseGuards(SessionGuard)
@ApiCookieAuth(ACCESS_COOKIE)
@ApiErrorResponse(HttpStatus.UNAUTHORIZED, "Требуется активная сессия")
export class WorkspacesController {
  constructor(
    @Inject(WorkspacesService)
    private readonly workspaces: WorkspacesService,
  ) {}

  @Post()
  @ApiOperation({ summary: "Создать пространство" })
  @ApiCreatedResponse({ standardSchema: WorkspaceMutationResponseSchema })
  @ApiErrorResponse(
    HttpStatus.BAD_REQUEST,
    "Некорректное название пространства",
  )
  createWorkspace(
    @CurrentUser() user: SessionUser,
    @Body({
      schema: CreateWorkspaceSchema,
      pipes: [StandardSchemaValidationPipe],
    })
    body: CreateWorkspace,
  ) {
    return this.workspaces.createWorkspace(body.name, user.id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Переименовать пространство" })
  @ApiParam({ name: "id", schema: { type: "string", format: "uuid" } })
  @ApiOkResponse({ standardSchema: WorkspaceMutationResponseSchema })
  @ApiErrorResponse(
    HttpStatus.BAD_REQUEST,
    "Некорректный UUID или название пространства",
  )
  @ApiErrorResponse(HttpStatus.FORBIDDEN, "Требуются права владельца")
  @ApiErrorResponse(HttpStatus.NOT_FOUND, "Пространство не найдено")
  editWorkspace(
    @CurrentUser() user: SessionUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body({
      schema: EditWorkspaceSchema,
      pipes: [StandardSchemaValidationPipe],
    })
    body: EditWorkspace,
  ) {
    return this.workspaces.editWorkspace(id, body.name, user.id);
  }

  @Get()
  @ApiOperation({ summary: "Получить пространства текущего пользователя" })
  @ApiOkResponse({ standardSchema: GetWorkspacesResponseSchema })
  getAllWorkspaces(@CurrentUser() user: SessionUser) {
    return this.workspaces.getAllWorkspaces(user.id);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Удалить пространство" })
  @ApiParam({ name: "id", schema: { type: "string", format: "uuid" } })
  @ApiNoContentResponse({ description: "Пространство удалено" })
  @ApiErrorResponse(HttpStatus.BAD_REQUEST, "Некорректный UUID пространства")
  @ApiErrorResponse(HttpStatus.FORBIDDEN, "Требуются права владельца")
  @ApiErrorResponse(HttpStatus.NOT_FOUND, "Пространство не найдено")
  removeWorkspace(
    @CurrentUser() user: SessionUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.workspaces.removeWorkspace(id, user.id);
  }

  @Get(":workspaceId/members")
  @ApiOperation({ summary: "Получить участников пространства" })
  @ApiParam({ name: "workspaceId", schema: { type: "string", format: "uuid" } })
  @ApiOkResponse({ standardSchema: WorkspaceMembersResponseSchema })
  @ApiErrorResponse(HttpStatus.BAD_REQUEST, "Некорректный UUID пространства")
  @ApiErrorResponse(HttpStatus.NOT_FOUND, "Пространство недоступно")
  getWorkspaceMembers(
    @CurrentUser() user: SessionUser,
    @Param("workspaceId", ParseUUIDPipe) workspaceId: string,
  ) {
    return this.workspaces.getWorkspaceMembers(workspaceId, user.id);
  }
}
