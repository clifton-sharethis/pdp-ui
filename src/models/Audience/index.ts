import { z } from "zod";

import { activationIdFields } from "./constants";
import { mappingIds, types } from "./constants";

const MappingIdSchema = z.enum(mappingIds);

export type MappingId = z.infer<typeof MappingIdSchema>;

const ActivationIdFieldsSchema = z.enum(activationIdFields);

export type ActivationIdField = z.infer<typeof ActivationIdFieldsSchema>;

const CustomAttributeFilterSchema = z.object({
  org_id: z.string(),
  dataset_id: z.string(),
  name: z.string(),
  key: z.string(),
  expected_size: z.coerce.number(),
  org_name: z.string(),
  seed_id: z.string(),
});

const LookaLikeModelSchema = z.object({
  org_id: z.string(),
  dataset_id: z.string(),
  name: z.string(),
  key: z.string(),
  expected_size: z.coerce.number(),
  org_name: z.string(),
  seed_id: z.string(),
  percentile: z.number().optional(),
});

const AudienceFiltersSchema = z
  .object({
    custom_attributes: z.array(CustomAttributeFilterSchema).optional(),
  })
  .catchall(z.array(z.string()));

export const AudienceSchema = z
  .object({
    type: z.enum(types).optional(),
    keywords: z.array(z.string()).optional(),
    urls: z.array(z.string()).optional(),
    countries: z.array(z.string()).optional(),
    filters: AudienceFiltersSchema.optional(),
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
    // Datasphere custom-audience record id, written back onto the embedded
    // audience by apa-api's syncAudience. This (not `_id`) is the id accepted
    // by GET organizations/audiences/:id.
    datasphere_id: z.string().optional(),
    smart_definition: z.boolean().optional(),
    suggested_keywords: z.array(z.string()).optional(),
    apa: z
      .object({
        conversationId: z.string(),
        conversation_deleted: z.boolean().optional(),
        conversationDeleted: z.boolean().optional(),
        tags: z.array(z.string()).optional(),
        taxonomy: z.preprocess(
          (val) => (val === "" || val === null ? undefined : val),
          z
            .object({
              _id: z.string().optional(),
              name: z.string().optional(),
              node_id: z.number().optional(),
              nodeId: z.number().optional(),
            })
            .optional()
        ),
      })
      .optional(),
    predictors: z.array(z.string()).optional(),
    updated_at: z.string().optional(),
    pdp_audience_delivery_fields: z.record(z.string()).optional(),
    taxonomy: z.preprocess(
      (val) => (val === "" || val === null ? undefined : val),
      z
        .object({
          _id: z.string().optional(),
          name: z.string().optional(),
          node_id: z.number().optional(),
          nodeId: z.number().optional(),
        })
        .optional()
    ),
    createdBy: z
      .object({
        email: z.string(),
      })
      .optional(),
    updatedBy: z
      .object({
        email: z.string(),
      })
      .optional(),
    updatedAt: z.string().optional(),
    createdAt: z.string().optional(),
    _id: z.string().optional(),
    models: z.array(LookaLikeModelSchema).optional(),
    purchase_based_data: z
      .object({
        brands: z.array(z.string()).optional().default([]),
        categories: z.array(z.string()).optional().default([]),
        lifestyles: z.array(z.string()).optional().default([]),
      })
      .optional(),
  })
  .passthrough();

export type CustomAttributeFilter = z.infer<typeof CustomAttributeFilterSchema>;
export type AudienceFilters = z.infer<typeof AudienceFiltersSchema>;
export type Audience = z.infer<typeof AudienceSchema>;
export type LookaLikeModel = z.infer<typeof LookaLikeModelSchema>;
export type PurchaseBasedData = NonNullable<Audience["purchase_based_data"]>;