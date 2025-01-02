import { z } from "zod";

export const GeoMapDataSchema = z.object({
  total_events: z.number(),
  countries: z.record(
    z.object({
      continent: z.string(),
      days: z.number(),
      id: z.string(),
      index_score: z.number(),
      name: z.string(),
      per_capita_score: z.number(),
      percent: z.number(),
      population: z.number(),
      population_rank: z.number(),
      region: z.string(),
      size: z.number(),
    })
  ),
});

export type GeoMapData = z.infer<typeof GeoMapDataSchema>;
