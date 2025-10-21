import { z } from "zod";

export const GeoMapDataSchema = z.object({
  countries: z.record(
    z.object({
      continent: z.string().nullable().optional(),
      id: z.string(),
      index_score: z.number(),
      name: z.string().nullable().optional(),
      percent: z.number(),
      region: z.string().nullable().optional(),
      size: z.number(),
    })
  ),
});

export type GeoMapData = z.infer<typeof GeoMapDataSchema>;
