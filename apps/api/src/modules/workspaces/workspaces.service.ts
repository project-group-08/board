import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";

@Injectable()
export class WorkspacesService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private async throwWorkspaceAccessError(id: string): Promise<never> {
    const workspace = await this.prisma.workspace.findFirst({
      where: { id },
      select: { id: true },
    });

    if (!workspace) {
      throw new NotFoundException("Workspace не найден");
    }

    throw new ForbiddenException("Нет прав на изменение workspace");
  }

  async createWorkspace(name: string, userId: number) {
    return this.prisma.workspace.create({
      data: {
        name,
        created_by: userId,
        members: {
          create: {
            user_id: userId,
            role: "owner",
          },
        },
      },
    });
  }

  async editWorkspace(id: string, name: string, userId: number) {
    const [workspace] = await this.prisma.workspace.updateManyAndReturn({
      where: {
        id,
        members: {
          some: {
            user_id: userId,
            role: "owner",
          },
        },
      },
      data: {
        name,
        updated_at: new Date(),
      },
    });

    if (!workspace) {
      await this.throwWorkspaceAccessError(id);
    }

    return workspace;
  }

  async getAllWorkspaces(userId: number) {
    const workspaces = await this.prisma.workspace.findMany({
      where: {
        members: {
          some: { user_id: userId },
        },
      },
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            members: true,
          },
        },
      },
    });

    return {
      workspaces: workspaces.map(({ _count, ...workspace }) => ({
        ...workspace,
        memberCount: _count.members,
      })),
    };
  }

  async removeWorkspace(workspaceId: string, userId: number) {
    const result = await this.prisma.workspace.deleteMany({
      where: {
        id: workspaceId,
        members: {
          some: {
            user_id: userId,
            role: "owner",
          },
        },
      },
    });

    if (result.count > 0) {
      return;
    }

    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { id: true },
    });

    if (!workspace) {
      throw new NotFoundException("Workspace не найден");
    }

    throw new ForbiddenException("Нет прав на удаление workspace");
  }

  async getWorkspaceMembers(workspaceId: string, userId: number) {
    const workspace = await this.prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        members: {
          some: { user_id: userId },
        },
      },
      select: {
        members: {
          select: {
            user_id: true,
            role: true,
            user: {
              select: {
                username: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!workspace) {
      throw new NotFoundException("Workspace не найден");
    }

    return {
      members: workspace.members.map(({ user_id, role, user }) => ({
        userId: user_id,
        username: user.username,
        email: user.email,
        role,
      })),
    };
  }
}
