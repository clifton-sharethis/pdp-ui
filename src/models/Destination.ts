import { z } from "zod";

export const destinationSchema =
  z.object({
    _id: z.string(),
    name: z.string(),
    slug: z.string(),
    code: z.string(),
    tags: z.array(z.string()),
    monthlyDelivery: z.boolean(),
    consent: z.string(),
    apiIntegration: z.string(),
    isProd: z.boolean(),
    allowCustom: z.boolean(),
    syncWithDatapipe: z.boolean(),
    created_at: z.date(),
    explodeTransformer: z.string(),
    joinColsDecoratorTransformer: z.string(),
    segmentsPerUserCapTransformer: z.string(),
    datasphereInputFields: z.array(
      z.object({
        name: z.string(),
        field: z.string(),
        type: z.string(),
      })
    ),
    apaInputFields: z.array(
      z.object({
        name: z.string(),
        field: z.string(),
        type: z.string(),
      })
    ),
    eventSources: z.array(z.string()),
    mappingId: z.string().optional(),
  })


export type Destination = z.infer<typeof destinationSchema>;
