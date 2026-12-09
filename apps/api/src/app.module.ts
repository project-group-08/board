import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { HealthController } from "./common/health.controller.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { WorkspacesModule } from "./modules/workspaces/workspaces.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule,
    WorkspacesModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
