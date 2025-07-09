import { z } from "zod";

export const TaxonomySchema = z.object({
  _id: z.string(),
  name: z.string(),
  estimatedSize: z.number(),
  created_by: z.object({
    _id: z.string(),
    email: z.string(),
  }),
  created_at: z.string(),
  updated_at: z.string(),
});

export const TaxonomyDefinitionSchema = z.object({
  _id: z.string(),
  name: z.string(),
  estimatedSize: z.number(),
  taxonomy_id: z.string(),
  created_by: z.object({
    _id: z.string(),
    email: z.string(),
  }),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Taxonomy = z.infer<typeof TaxonomySchema>;
export type TaxonomyDefinition = z.infer<typeof TaxonomyDefinitionSchema>;