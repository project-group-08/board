import "reflect-metadata";
import { Logger, Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { Mailer, MailModule, SmtpTransport } from "@nestjs/mail";
import {
  AUTH_EMAIL_QUEUE,
  MailQueueKeySchema,
} from "@tabula/contracts/jobs/auth-email";
import { INVITATION_EMAIL_QUEUE } from "@tabula/contracts/jobs/invitation-email";
import { Worker } from "bullmq";

import { deliver } from "./deliver.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        retry: false as const,
        from: config.get<string>("MAIL_FROM", "no-reply@pg-8.ru"),
        transport: new SmtpTransport({
          url: config.getOrThrow<string>("SMTP_URL"),
          startTls: config.get<"required" | "opportunistic" | "never">(
            "SMTP_STARTTLS",
            "required",
          ),
        }),
      }),
    }),
  ],
})
class WorkerModule {}

async function start() {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  const config = app.get(ConfigService);
  const key = Buffer.from(
    MailQueueKeySchema.parse(config.getOrThrow<string>("MAIL_QUEUE_KEY")),
    "base64",
  );
  const origin = new URL(config.getOrThrow<string>("APP_URL"));
  const mailer = app.get(Mailer);
  const workers = ([AUTH_EMAIL_QUEUE, INVITATION_EMAIL_QUEUE] as const).map(
    (queue) => {
      const worker = new Worker(
        queue,
        (job) => deliver(job.data, key, origin, mailer, queue),
        { connection: { url: config.getOrThrow<string>("REDIS_URL") } },
      );
      worker.on("completed", (job, result) =>
        Logger.log({ id: job.id, attempt: job.attemptsMade, result }),
      );
      worker.on("failed", (job) =>
        Logger.warn({
          id: job?.id,
          attempt: job?.attemptsMade,
          result: "failed",
        }),
      );
      worker.on("error", () =>
        Logger.error("Ошибка подключения к очереди почты"),
      );
      return worker;
    },
  );
  const close = async () => {
    await Promise.all(workers.map((worker) => worker.close()));
    await app.close();
  };
  process.once("SIGINT", () => void close());
  process.once("SIGTERM", () => void close());
}
void start().catch(() => {
  Logger.error("Не удалось запустить почтовый воркер");
  process.exitCode = 1;
});
