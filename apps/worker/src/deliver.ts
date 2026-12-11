import { createDecipheriv } from "node:crypto";

import { MailError, type Mailer } from "@nestjs/mail";
import {
  AUTH_EMAIL_QUEUE,
  AuthEmailJobSchema,
  AuthEmailPayloadSchema,
} from "@tabula/contracts/jobs/auth-email";
import {
  INVITATION_EMAIL_QUEUE,
  InvitationEmailPayloadSchema,
} from "@tabula/contracts/jobs/invitation-email";
import { UnrecoverableError } from "bullmq";

import { renderInvitationEmail } from "./templates/invitation-email.js";
import { renderLoginEmail } from "./templates/login-email.js";

export async function deliver(
  data: unknown,
  key: Buffer,
  origin: URL,
  mailer: Pick<Mailer, "send">,
  queue:
    | typeof AUTH_EMAIL_QUEUE
    | typeof INVITATION_EMAIL_QUEUE = AUTH_EMAIL_QUEUE,
) {
  const payload = decode(data, key, queue);
  if (Date.parse(payload.expiresAt) <= Date.now()) return "expired";
  let message;
  if ("inviteToken" in payload) {
    const link = new URL(`/invite/${payload.inviteToken}`, origin);
    message = renderInvitationEmail(payload.target, payload.name, link);
  } else {
    const link = new URL("/auth/confirm", origin);
    link.hash = new URLSearchParams({ token: payload.token }).toString();
    message = renderLoginEmail(link);
  }
  try {
    await mailer.send({
      to: payload.email,
      ...message,
    });
  } catch (error) {
    if (error instanceof MailError && error.permanent)
      throw new UnrecoverableError("SMTP отклонил письмо");
    throw new Error("SMTP временно недоступен");
  }
  return "sent";
}

function decode(
  data: unknown,
  key: Buffer,
  queue: typeof AUTH_EMAIL_QUEUE | typeof INVITATION_EMAIL_QUEUE,
) {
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
    const schema =
      queue === INVITATION_EMAIL_QUEUE
        ? InvitationEmailPayloadSchema
        : AuthEmailPayloadSchema;
    return schema.parse(JSON.parse(bytes.toString("utf8")));
  } catch {
    throw new UnrecoverableError("Некорректное почтовое задание");
  }
}
