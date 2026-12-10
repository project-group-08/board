import { z } from "zod";

export const CreateBoardSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export type CreateBoard = z.infer<typeof CreateBoardSchema>;

export const TrashedBoardSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  updatedAt: z.iso.datetime(),
  deletedAt: z.iso.datetime(),
});

export const WorkspaceBoardTrashSchema = z.object({
  boards: z.array(TrashedBoardSchema),
});

export type WorkspaceBoardTrash = z.infer<typeof WorkspaceBoardTrashSchema>;
