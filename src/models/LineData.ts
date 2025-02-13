import { z } from "zod";

const DateDatumSchema = z.record(z.number());

export const LineDataSchema = z.object({
  daily: DateDatumSchema,
  weekly: DateDatumSchema,
  monthly: DateDatumSchema,
});

export type LineData = z.infer<typeof LineDataSchema>;
