import { z } from "zod";

export const AUTH_EMAIL_QUEUE = "auth-email";
export const AuthEmailJobSchema = z.object({
  iv: z.base64url().length(16),
  tag: z.base64url().length(22),
  ciphertext: z.base64url().min(1),
});
export type AuthEmailJob = z.infer<typeof AuthEmailJobSchema>;
export const AuthEmailPayloadSchema = z.object({
  email: z.email().max(320),
  token: z.base64url().length(43),
  expiresAt: z.iso.datetime(),
});
export type AuthEmailPayload = z.infer<typeof AuthEmailPayloadSchema>;
export const MailQueueKeySchema = z
  .base64()
  .length(44)
  .refine((key) => key.endsWith("=") && !key.endsWith("=="));
