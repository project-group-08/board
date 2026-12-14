import { Module } from "@nestjs/common";

import { PrismaModule } from "../../prisma/prisma.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { SessionGuard } from "../auth/session.guard.js";
import { BoardsController } from "./boards.controller.js";
import { BoardsService } from "./boards.service.js";

@Module({
  imports: [PrismaModule, AuthModule],
  providers: [BoardsService, SessionGuard],
  controllers: [BoardsController],
})
export class BoardsModule {}
