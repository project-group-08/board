import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";

import { AppModule } from "./app.module.js";
import { setupSwagger } from "./common/swagger.js";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const trustedProxy = config.get<string>("TRUSTED_PROXY");
  if (trustedProxy) {
    app.set("trust proxy", trustedProxy);
  }

  app.setGlobalPrefix("api");
  if (config.get<string>("NODE_ENV") !== "production") {
    setupSwagger(app);
  }
  app.enableShutdownHooks();

  const host = "0.0.0.0";

  await app.listen(4000, host);
}

bootstrap().catch(() => {
  Logger.error("Ошибка запуска API", "Bootstrap");
  process.exitCode = 1;
});
