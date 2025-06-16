import { z } from "zod";

export const PredictorAttributeSchema = z.object({
  original: z.string(),
  transformed: z.string(),
});

export type PredictorAttribute = z.infer<typeof PredictorAttributeSchema>;
