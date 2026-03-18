import { z } from "zod";

export const DatasetDeletionRequestSchema = z.object({
  deletable: z.boolean(),
  resources: z.array(
    z.object({
      _id: z.string(),
      name: z.string(),
      dataSource: z
        .object({
          _id: z.string().optional(),
          name: z.string().optional(),
          index: z.string().optional(),
        })
        .passthrough(),
    }).passthrough()
  ),
});

export type DatasetDeletionRequest = z.infer<
  typeof DatasetDeletionRequestSchema
>;
