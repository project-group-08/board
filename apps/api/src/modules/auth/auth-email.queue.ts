import { createCipheriv, randomBytes } from "node:crypto";

import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  AUTH_EMAIL_QUEUE,
  MailQueueKeySchema,
  type AuthEmailJob,
  type AuthEmailPayload,
} from "@tabula/contracts/jobs/auth-email";
import { Queue } from "bullmq";

@Injectable()
export class AuthEmailQueue implements OnModuleDestroy {
  private queue?: Queue<AuthEmailJob>;
  constructor(@Inject(ConfigService) private readonly config: ConfigService) {}

  async enqueue(payload: AuthEmailPayload) {
    const key = Buffer.from(
      MailQueueKeySchema.parse(
        this.config.getOrThrow<string>("MAIL_QUEUE_KEY"),
      ),
      "base64",
    );
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const ciphertext = Buffer.concat([
      cipher.update(JSON.stringify(payload), "utf8"),
      cipher.final(),
    ]);
    if (!this.queue) {
      this.queue = new Queue<AuthEmailJob>(AUTH_EMAIL_QUEUE, {
        connection: {
          url: this.config.getOrThrow<string>("REDIS_URL"),
          enableOfflineQueue: false,
          maxRetriesPerRequest: 1,
          connectTimeout: 3000,
          commandTimeout: 3000,
        },
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: "exponential", delay: 10000 },
          removeOnComplete: true,
          removeOnFail: { count: 1000 },
        },
      });
      this.queue.on("error", () =>
        Logger.warn("Соединение с очередью почты недоступно", "AuthEmailQueue"),
      );
    }
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.queue.waitUntilReady(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("Очередь недоступна")),
            4000,
          );
        }),
      ]);
      await this.queue.add(AUTH_EMAIL_QUEUE, {
        iv: iv.toString("base64url"),
        tag: cipher.getAuthTag().toString("base64url"),
        ciphertext: ciphertext.toString("base64url"),
      });
    } finally {
      clearTimeout(timer);
    }
  }

  async onModuleDestroy() {
    await this.queue?.close();
  }
}
