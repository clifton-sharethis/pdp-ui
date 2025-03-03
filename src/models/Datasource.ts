import { z } from "zod";

export const datasourceSchema = z.object({
  _id: z.string(),
  name: z.string(),
  index: z.string(),
  samplingRates: z.record(z.string(), z.string()),
  default: z.boolean().optional(),
  createdAt: z.string(),
});

export type Datasource = z.infer<typeof datasourceSchema>;
