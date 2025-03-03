import { z } from "zod";

export const DatasetSchema = z.object({
  _id: z.string(),
  name: z.string(),
  category: z.string(),
  size: z.number().optional(),
  createdBy: z.object({
    email: z.string(),
  }),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Dataset = z.infer<typeof DatasetSchema>;
