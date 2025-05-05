import { z } from "zod";

export const orgDataSourceSchema = z
  .object({
    _id: z.string().optional(),
    name: z.string().optional(),
    index: z.string().optional(),
    sampling_rates: z
      .object({
        "30x30": z.string().optional(),
        "1x30": z.string().optional(),
        "7x30": z.string().optional(),
      })
      .optional(),
  })
  .passthrough()
  .optional();

  export type OrgDataSources = z.infer<typeof orgDataSourceSchema>
