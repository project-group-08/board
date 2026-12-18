import { Module } from "@nestjs/common";

import { PrismaModule } from "../../prisma/prisma.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { BoardAccessGuard } from "./access/board-access.guard.js";
import {
  BoardAccessPolicy,
  WorkspaceBoardAccessPolicy,
} from "./access/board-access.policy.js";
import { BoardsController } from "./boards.controller.js";
import { BoardsService } from "./boards.service.js";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [BoardsController],
  providers: [
    BoardsService,
    BoardAccessGuard,
    {
      provide: BoardAccessPolicy,
      useClass: WorkspaceBoardAccessPolicy,
    },
  ],
  exports: [BoardsService, BoardAccessGuard],
})
export class BoardsModule {}
