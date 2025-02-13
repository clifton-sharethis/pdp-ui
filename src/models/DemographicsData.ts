import { z } from "zod";

const DataValueSchema = z.object({
  value: z.number(),
  percentage: z.number(),
});

export const DemographicsDataSchema = z.object({
  ages: z.object({
    "18_24": DataValueSchema.optional(),
    "25_34": DataValueSchema.optional(),
    "35_44": DataValueSchema.optional(),
    "45_54": DataValueSchema.optional(),
    "55_64": DataValueSchema.optional(),
    gt65: DataValueSchema.optional(),
  }),
  genders: z.object({
    female: DataValueSchema.optional(),
    male: DataValueSchema.optional(),
  }),
  incomes: z.object({
    "30k_50k": DataValueSchema.optional(),
    "50k_74k": DataValueSchema.optional(),
    "75k_99k": DataValueSchema.optional(),
    gt_150k: DataValueSchema.optional(),
    lt_30k: DataValueSchema.optional(),
  }),
});

export type DemographicsData = z.infer<typeof DemographicsDataSchema>;
