import { z } from "zod";

export const CreateWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export type CreateWorkspace = z.infer<typeof CreateWorkspaceSchema>;

export const EditWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export type EditWorkspace = z.infer<typeof EditWorkspaceSchema>;

export const WorkspaceMemberSchema = z.object({
  userId: z.number().int(),
  username: z.string().nullable(),
  email: z.email(),
  role: z.enum(["owner", "editor", "viewer"]),
});

export const WorkspaceMembersResponseSchema = z.object({
  members: z.array(WorkspaceMemberSchema),
});

export type WorkspaceMembersResponse = z.infer<
  typeof WorkspaceMembersResponseSchema
>;

export const WorkspaceSummarySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  memberCount: z.number().int().nonnegative(),
  personal: z.boolean().default(false),
});

export type WorkspaceSummary = z.infer<typeof WorkspaceSummarySchema>;

export const GetWorkspacesResponseSchema = z.object({
  workspaces: z.array(WorkspaceSummarySchema),
});

export type GetWorkspacesResponse = z.infer<typeof GetWorkspacesResponseSchema>;
