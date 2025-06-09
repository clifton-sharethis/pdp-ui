import { z } from "zod";

export const SimpleDestinationSchema = z.object({
  _id: z.string(),
  name: z.string(),
  externalId: z.string().optional().default(""),
  slug: z.string(),
  apiIntegration: z.string().optional().default(""),
});

export type SimpleDestination = z.infer<typeof SimpleDestinationSchema>;
