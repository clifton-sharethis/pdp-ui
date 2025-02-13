import { z } from "zod";

export const DatumSchema = z.object({
  total: z.number(),
  percentage: z.number(),
  overindex: z.number(),
  key: z.string().optional(),
});

export type Datum = z.infer<typeof DatumSchema>;
