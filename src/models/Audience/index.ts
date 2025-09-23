import { z } from "zod";

import { activationIdFields } from "./constants";
import { mappingIds, types } from "./constants";

const MappingIdSchema = z.enum(mappingIds);

export type MappingId = z.infer<typeof MappingIdSchema>;

const ActivationIdFieldsSchema = z.enum(activationIdFields);

export type ActivationIdField = z.infer<typeof ActivationIdFieldsSchema>;

export const AudienceSchema = z
  .object({
    type: z.enum(types).optional(),
    keywords: z.array(z.string()).optional(),
    urls: z.array(z.string()).optional(),
    countries: z.array(z.string()).optional(),
    filters: z.record(z.array(z.string())).optional(),
    name: z.string().optional().default(""),
    name_prefix: z.string().optional(),
    destinations: z
      .array(
        z.object({
          name: z.string(),
          _id: z.string(),
          slug: z.string(),
          external_id: z.string().optional(),
          apiIntegration: z.string().optional(),
        })
      )
      .optional(),
    destination_sizes: z.record(z.number()).optional(),
    tags: z.array(z.string()).optional(),
    status: z
      .enum(["draft", "approved", "submitted", "processed", "archived"])
      .optional(),
    smart_definition: z.boolean().optional(),
    suggested_keywords: z.array(z.string()).optional(),
    apa: z
      .object({
        conversationId: z.string(),
        tags: z.array(z.string()).optional(),
        taxonomy: z
          .object({
            _id: z.string().optional(),
            name: z.string().optional(),
            node_id: z.number().optional(),
          })
          .optional(),
      })
      .optional(),
    predictors: z.array(z.string()).optional(),
    updated_at: z.string().optional(),
    pdp_audience_delivery_fields: z.record(z.string()).optional(),
  })
  .passthrough();

export type Audience = z.infer<typeof AudienceSchema>;
