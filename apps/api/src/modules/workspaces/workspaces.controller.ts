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
import { ApiOkResponse } from "@nestjs/swagger";
import {
  CreateWorkspaceSchema,
  EditWorkspaceSchema,
  type EditWorkspace,
  type CreateWorkspace,
  WorkspaceMembersResponseSchema,
  GetWorkspacesResponseSchema,
} from "@tabula/contracts/http/workspaces";

import { CurrentUser } from "../auth/current-user.decorator.js";
import { type SessionUser } from "../auth/session-request.js";
import { SessionGuard } from "../auth/session.guard.js";
import { WorkspacesService } from "./workspaces.service.js";

@Controller("workspaces")
@UseGuards(SessionGuard)
export class WorkspacesController {
  constructor(
    @Inject(WorkspacesService)
    private readonly workspaces: WorkspacesService,
  ) {}

  @Post()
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
  @ApiOkResponse({ standardSchema: GetWorkspacesResponseSchema })
  getAllWorkspaces(@CurrentUser() user: SessionUser) {
    return this.workspaces.getAllWorkspaces(user.id);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  removeWorkspace(
    @CurrentUser() user: SessionUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.workspaces.removeWorkspace(id, user.id);
  }

  @Get(":workspaceId/members")
  @ApiOkResponse({ standardSchema: WorkspaceMembersResponseSchema })
  getWorkspaceMembers(
    @CurrentUser() user: SessionUser,
    @Param("workspaceId", ParseUUIDPipe) workspaceId: string,
  ) {
    return this.workspaces.getWorkspaceMembers(workspaceId, user.id);
  }
}
