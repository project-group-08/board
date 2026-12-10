import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";

@Injectable()
export class BoardsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async createBoard(name: string, userId: number, workspaceId: string) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspace_id_user_id: {
          workspace_id: workspaceId,
          user_id: userId,
        },
      },
      select: { role: true },
    });

    if (!membership) {
      throw new NotFoundException("Workspace не найден");
    }

    if (membership.role === "viewer") {
      throw new ForbiddenException("Нет прав создавать доски");
    }

    return this.prisma.board.create({
      data: {
        name,
        created_by: userId,
        workspace_id: workspaceId,
      },
    });
  }

  async getWorkspaceBoards(workspaceId: string, userId: number) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspace_id_user_id: {
          workspace_id: workspaceId,
          user_id: userId,
        },
      },
      select: { user_id: true },
    });

    if (!membership) {
      throw new NotFoundException("Workspace не найден");
    }

    const boards = await this.prisma.board.findMany({
      where: {
        workspace_id: workspaceId,
        deleted_at: null,
      },
      orderBy: { updated_at: "desc" },
      select: {
        id: true,
        name: true,
        updated_at: true,
      },
    });

    return {
      boards: boards.map(({ id, name, updated_at }) => ({
        id,
        title: name,
        updatedAt: updated_at.toISOString(),
      })),
    };
  }

  async getWorkspaceBoardTrash(workspaceId: string, userId: number) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspace_id_user_id: {
          workspace_id: workspaceId,
          user_id: userId,
        },
      },
      select: { user_id: true },
    });

    if (!membership) {
      throw new NotFoundException("Workspace не найден");
    }

    const boards = await this.prisma.board.findMany({
      where: {
        workspace_id: workspaceId,
        deleted_at: { not: null },
      },
      orderBy: { deleted_at: "desc" },
      select: {
        id: true,
        name: true,
        updated_at: true,
        deleted_at: true,
      },
    });

    return {
      boards: boards.flatMap(({ id, name, updated_at, deleted_at }) =>
        deleted_at === null
          ? []
          : [
              {
                id,
                title: name,
                updatedAt: updated_at.toISOString(),
                deletedAt: deleted_at.toISOString(),
              },
            ],
      ),
    };
  }

  async deleteBoard(
    workspaceId: string,
    boardId: string,
    userId: number,
  ): Promise<void> {
    const result = await this.prisma.board.updateMany({
      where: {
        id: boardId,
        workspace_id: workspaceId,
        deleted_at: null,
        workspace: {
          is: {
            members: {
              some: {
                user_id: userId,
                role: { in: ["owner", "editor"] },
              },
            },
          },
        },
      },
      data: {
        deleted_at: new Date(),
        updated_at: new Date(),
      },
    });

    if (result.count > 0) {
      return;
    }

    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspace_id_user_id: {
          workspace_id: workspaceId,
          user_id: userId,
        },
      },
      select: { role: true },
    });

    if (!membership) {
      throw new NotFoundException("Workspace не найден");
    }

    if (membership.role === "viewer") {
      throw new ForbiddenException("Нет прав удалять доски");
    }

    throw new NotFoundException("Доска не найдена");
  }
}
