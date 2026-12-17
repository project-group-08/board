import { z } from "zod";

export const CreateBoardSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export type CreateBoard = z.infer<typeof CreateBoardSchema>;

export const CreateBoardResponseSchema = z.object({
  id: z.uuid(),
  workspace_id: z.uuid(),
  name: z.string(),
  created_by: z.number().int(),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
  deleted_at: z.iso.datetime().nullable(),
});

export const WorkspaceBoardsResponseSchema = z.object({
  boards: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      updatedAt: z.iso.datetime(),
    }),
  ),
});

export const TrashedBoardSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  deletedAt: z.iso.datetime(),
});

export const WorkspaceBoardTrashSchema = z.object({
  boards: z.array(TrashedBoardSchema),
});

export type WorkspaceBoardTrash = z.infer<typeof WorkspaceBoardTrashSchema>;
