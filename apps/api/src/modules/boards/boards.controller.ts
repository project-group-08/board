import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
} from "@nestjs/common";
import {
  CreateBoardSchema,
  type CreateBoard,
} from "@tabula/contracts/http/boards";

import { CurrentUser } from "../auth/current-user.decorator.js";
import { type SessionUser } from "../auth/session-request.js";
import { SessionGuard } from "../auth/session.guard.js";
import { BoardsService } from "./boards.service.js";

@Controller("workspaces/:workspaceId/boards")
@UseGuards(SessionGuard)
export class BoardsController {
  constructor(@Inject(BoardsService) private readonly service: BoardsService) {}

  @Post()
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
  getWorkspaceBoards(
    @CurrentUser() user: SessionUser,
    @Param("workspaceId", ParseUUIDPipe) workspaceId: string,
  ) {
    return this.service.getWorkspaceBoards(workspaceId, user.id);
  }
}
