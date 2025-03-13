import { z } from "zod";

export const AccessKeySchema = z.object({
  createdAt: z.string(),
  createdBy: z.object({
    email: z.string(),
  }),
  publicAccessKey: z.string(),
});

export type AccessKey = z.infer<typeof AccessKeySchema>;
