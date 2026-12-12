import { Inject, Injectable } from "@nestjs/common";
import type { BoardRole } from "@tabula/contracts/common";

import { PrismaService } from "../../../prisma/prisma.service.js";

export type BoardAccessSubject = {
  id: string;
  workspace_id: string;
  created_by: number;
};

export abstract class BoardAccessPolicy {
  abstract getRole(
    userId: number,
    board: BoardAccessSubject,
  ): Promise<BoardRole | null>;

  abstract canCreate(
    userId: number,
    workspaceId: string,
  ): Promise<boolean | null>;

  abstract listScope(
    userId: number,
    workspaceId: string,
    list: "boards" | "trash",
  ): Promise<BoardListScope | null>;
}

export type BoardListScope = { createdBy: number | null };

const CREATE_BOARD_PERMISSION = "workspace.board.create";

@Injectable()
export class WorkspaceBoardAccessPolicy extends BoardAccessPolicy {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {
    super();
  }

  async getRole(userId: number, board: BoardAccessSubject) {
    const role = await this.memberRole(userId, board.workspace_id);
    if (!role) {
      return null;
    }
    return board.created_by === userId ? "owner" : role;
  }

  async canCreate(userId: number, workspaceId: string) {
    const member = await this.prisma.workspaceMember.findUnique({
      where: {
        workspace_id_user_id: { workspace_id: workspaceId, user_id: userId },
      },
      select: {
        assigned_role: {
          select: {
            permissions: {
              where: { permission_code: CREATE_BOARD_PERMISSION },
              select: { permission_code: true },
            },
          },
        },
      },
    });
    return member ? member.assigned_role.permissions.length > 0 : null;
  }

  async listScope(userId: number, workspaceId: string) {
    const role = await this.memberRole(userId, workspaceId);
    return role ? { createdBy: null } : null;
  }

  private async memberRole(userId: number, workspaceId: string) {
    const member = await this.prisma.workspaceMember.findUnique({
      where: {
        workspace_id_user_id: { workspace_id: workspaceId, user_id: userId },
      },
      select: { role: true },
    });
    return member?.role ?? null;
  }
}
