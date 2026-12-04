import { createDecipheriv, randomBytes } from "node:crypto";

import { ConfigService } from "@nestjs/config";
import {
  AUTH_EMAIL_QUEUE,
  AuthEmailJobSchema,
} from "@tabula/contracts/jobs/auth-email";
import { expect, it, vi } from "vitest";

import { AuthEmailQueue } from "../src/modules/auth/auth-email.queue.js";

const mocks = vi.hoisted(() => ({
  init: vi.fn<(...args: unknown[]) => void>(),
  add: vi.fn<(name: string, data: unknown) => Promise<void>>(),
  close: vi.fn<() => Promise<void>>(),
}));
vi.mock("bullmq", () => ({
  Queue: class {
    constructor(...args: unknown[]) {
      mocks.init(...args);
    }
    on = vi.fn<() => void>();
    waitUntilReady = vi.fn<() => Promise<void>>();
    add = mocks.add;
    close = mocks.close;
  },
}));
it("шифрует адрес и токен и ограничивает повторы тремя попытками", async () => {
  const key = randomBytes(32);
  const queue = new AuthEmailQueue(
    new ConfigService({
      REDIS_URL: "redis://localhost:6379",
      MAIL_QUEUE_KEY: key.toString("base64"),
    }),
  );
  const payload = {
    email: "one@example.test",
    token: randomBytes(32).toString("base64url"),
    expiresAt: new Date().toISOString(),
  };
  await queue.enqueue(payload);
  expect(mocks.init).toHaveBeenCalledWith(
    AUTH_EMAIL_QUEUE,
    expect.objectContaining({
      defaultJobOptions: expect.objectContaining({
        attempts: 3,
        backoff: { type: "exponential", delay: 10000 },
      }),
    }),
  );
  const job = AuthEmailJobSchema.parse(mocks.add.mock.calls[0]?.[1]);
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(job.iv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(job.tag, "base64url"));
  expect(
    JSON.parse(
      Buffer.concat([
        decipher.update(Buffer.from(job.ciphertext, "base64url")),
        decipher.final(),
      ]).toString(),
    ),
  ).toEqual(payload);
  await queue.onModuleDestroy();
  expect(mocks.close).toHaveBeenCalledOnce();
});
