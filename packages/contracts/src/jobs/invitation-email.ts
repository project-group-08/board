import { z } from "zod";

import { AuthEmailPayloadSchema } from "./auth-email.js";

export const INVITATION_EMAIL_QUEUE = "invitation-email";
export const InvitationEmailPayloadSchema = AuthEmailPayloadSchema.pick({
  email: true,
  expiresAt: true,
}).extend({
  inviteToken: z.base64url().min(1),
  target: z.enum(["workspace", "board"]),
  name: z.string().trim().min(1),
});
export type InvitationEmailPayload = z.infer<
  typeof InvitationEmailPayloadSchema
>;
