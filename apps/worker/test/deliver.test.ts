import { createCipheriv, randomBytes } from "node:crypto";

import { MailError, type Mailer } from "@nestjs/mail";
import { AuthEmailJobSchema } from "@tabula/contracts/jobs/auth-email";
import { INVITATION_EMAIL_QUEUE } from "@tabula/contracts/jobs/invitation-email";
import { UnrecoverableError } from "bullmq";
import { expect, it, vi } from "vitest";

import { deliver } from "../src/deliver.js";
const key = randomBytes(32);
const origin = new URL("https://board.example.test");
const email = "user@example.test";
const token = randomBytes(32).toString("base64url");
function job(expiresAt = new Date(Date.now() + 60_000)) {
  return encrypt({ email, token, expiresAt });
}
function encrypt(payload: unknown) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload)),
    cipher.final(),
  ]);
  return {
    iv: iv.toString("base64url"),
    ciphertext: ciphertext.toString("base64url"),
    tag: cipher.getAuthTag().toString("base64url"),
  };
}
it("повторяет отправку с той же ссылкой после временного сбоя", async () => {
  const data = job();
  const send = vi
    .fn<Mailer["send"]>()
    .mockRejectedValueOnce(new Error("timeout"));
  await expect(deliver(data, key, origin, { send })).rejects.toThrow(
    "SMTP временно недоступен",
  );
  await expect(deliver(data, key, origin, { send })).resolves.toBe("sent");
  expect(send.mock.calls[0]).toEqual(send.mock.calls[1]);
  expect(send).toHaveBeenCalledWith({
    to: email,
    subject: "Вход в Tabula",
    html: expect.stringContaining(
      `href="${origin.origin}/auth/confirm#token=${token}"`,
    ),
    text: expect.stringContaining(
      origin.origin + "/auth/confirm#token=" + token,
    ),
  });
});
it("пропускает просроченную ссылку", async () => {
  const send = vi.fn<Mailer["send"]>();
  await expect(deliver(job(new Date(0)), key, origin, { send })).resolves.toBe(
    "expired",
  );
  expect(send).not.toHaveBeenCalled();
});
it.each([
  ["board", "на доску"],
  ["workspace", "в пространство"],
])("отправляет приглашение %s", async (target, destination) => {
  const send = vi.fn<Mailer["send"]>();
  const data = encrypt({
    email,
    expiresAt: new Date(Date.now() + 60000),
    inviteToken: token,
    name: "Команда",
    target,
  });
  await expect(
    deliver(data, key, origin, { send }, INVITATION_EMAIL_QUEUE),
  ).resolves.toBe("sent");
  expect(send).toHaveBeenCalledWith({
    to: email,
    subject: `Приглашение ${destination} Tabula`,
    html: expect.stringContaining(`href="${origin.origin}/invite/${token}"`),
    text: expect.stringContaining("Команда"),
  });
});
it("отклоняет задание входа в очереди приглашений", async () => {
  const send = vi.fn<Mailer["send"]>();
  await expect(
    deliver(job(), key, origin, { send }, INVITATION_EMAIL_QUEUE),
  ).rejects.toThrow(UnrecoverableError);
  expect(send).not.toHaveBeenCalled();
});
it("отклоняет повреждённое задание до SMTP", async () => {
  const data = job();
  const send = vi.fn<Mailer["send"]>();
  expect(AuthEmailJobSchema.safeParse(data).success).toBe(true);
  expect(AuthEmailJobSchema.safeParse({ ...data, iv: "!" }).success).toBe(
    false,
  );
  await expect(
    deliver(data, randomBytes(32), origin, { send }),
  ).rejects.toThrow(UnrecoverableError);
  expect(send).not.toHaveBeenCalled();
});
it("завершает задание при постоянном отказе SMTP", async () => {
  const send = vi
    .fn<Mailer["send"]>()
    .mockRejectedValue(new MailError("permanent", { permanent: true }));
  await expect(deliver(job(), key, origin, { send })).rejects.toThrow(
    UnrecoverableError,
  );
});
