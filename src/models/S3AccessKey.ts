import { z } from "zod";

export const s3AccessKeySchema = z.object({
    publicAccessKey: z.string(),
    secretAccessKey: z.string(),
    deleted: z.boolean().optional(),
    createdAt: z.string(),
    createdBy: z.object({}),
    deletedAt: z.string(),
    deletedBy: z.object({}),
    updatedAt: z.string(),
    updatedBy: z.object({}),
  });
  
  export type S3AccessKey = z.infer<typeof s3AccessKeySchema>;