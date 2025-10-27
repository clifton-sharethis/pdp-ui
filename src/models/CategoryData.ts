import { z } from "zod";

import { DatumSchema } from "./Datum";

export const CategoryDataSchema = z.record(
  DatumSchema.extend({
    level: z.string(),
    key: z.string().optional(),
  })
);

export type CategoryData = z.infer<typeof CategoryDataSchema>;
