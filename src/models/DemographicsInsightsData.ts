import { z } from "zod";

const DataValueSchema = z.object({
  value: z.number(),
  percentage: z.number(),
  overindex: z.number(),
});

// Schema for Custom Insights Demographics with dynamic keys
export const DemographicsInsightsDataSchema = z.object({
  ages: z.record(z.string(), DataValueSchema).optional(),
  genders: z.record(z.string(), DataValueSchema).optional(),
  incomes: z.record(z.string(), DataValueSchema).optional(),
  dwelling_types: z.record(z.string(), DataValueSchema).optional(),
  education: z.record(z.string(), DataValueSchema).optional(),
  home_owner: z.record(z.string(), DataValueSchema).optional(),
  marital_statuses: z.record(z.string(), DataValueSchema).optional(),
  net_worths: z.record(z.string(), DataValueSchema).optional(),
  occupation_categories: z.record(z.string(), DataValueSchema).optional(),
  household_incomes: z.record(z.string(), DataValueSchema).optional(),
  political_parties: z.record(z.string(), DataValueSchema).optional(),
});

export type DemographicsInsightsData = z.infer<
  typeof DemographicsInsightsDataSchema
>;

export type DemographicChartType =
  | "ages"
  | "dwelling_types"
  | "education"
  | "genders"
  | "home_owner"
  | "household_incomes"
  | "incomes"
  | "marital_statuses"
  | "net_worths"
  | "occupation_categories"
  | "political_parties";
