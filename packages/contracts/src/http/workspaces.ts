import { z } from "zod";

export const CreateWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export type CreateWorkspace = z.infer<typeof CreateWorkspaceSchema>;

export const EditWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export type EditWorkspace = z.infer<typeof EditWorkspaceSchema>;
