import { z } from "zod";

export const clientKeySchema = z.object({
  _id: z.string(),
  name: z.string(),
  clientId: z.string(),
  accessKey: z.string().optional(),
  clientSecret: z.string().optional(),
  clientType: z.enum(["confidential", "public"]).default("confidential"),
  expiresAt: z.string().nullable().optional(),
  deleted: z.boolean().optional(),
  createdAt: z.string(),
  createdBy: z.string(),
  organizationId: z.string().optional(),
});

export type ClientKey = z.infer<typeof clientKeySchema>;
