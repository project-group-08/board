import { createDecipheriv } from "node:crypto";

import { MailError, type Mailer } from "@nestjs/mail";
import {
  AuthEmailJobSchema,
  AuthEmailPayloadSchema,
} from "@tabula/contracts/jobs/auth-email";
import { UnrecoverableError } from "bullmq";

import { renderLoginEmail } from "./templates/login-email.js";

export async function deliver(
  data: unknown,
  key: Buffer,
  origin: URL,
  mailer: Pick<Mailer, "send">,
) {
  const payload = decode(data, key);
  if (Date.parse(payload.expiresAt) <= Date.now()) return "expired";
  const link = new URL("/auth/confirm", origin);
  link.hash = new URLSearchParams({ token: payload.token }).toString();
  try {
    await mailer.send({
      to: payload.email,
      ...renderLoginEmail(link),
    });
  } catch (error) {
    if (error instanceof MailError && error.permanent)
      throw new UnrecoverableError("SMTP отклонил письмо");
    throw new Error("SMTP временно недоступен");
  }
  return "sent";
}

function decode(data: unknown, key: Buffer) {
  try {
    const job = AuthEmailJobSchema.parse(data);
    const decipher = createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(job.iv, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(job.tag, "base64url"));
    const bytes = Buffer.concat([
      decipher.update(Buffer.from(job.ciphertext, "base64url")),
      decipher.final(),
    ]);
    return AuthEmailPayloadSchema.parse(JSON.parse(bytes.toString("utf8")));
  } catch {
    throw new UnrecoverableError("Некорректное задание авторизации");
  }
}
