import { z } from "zod";

export const CreateBoardSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export type CreateBoard = z.infer<typeof CreateBoardSchema>;
