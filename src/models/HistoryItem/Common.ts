import {
  ChartPie,
  CopyPlus,
  CreditCard,
  Database,
  Filter,
  LucideIcon,
  Send,
  Sparkles,
  Tags,
  TrendingUp,
} from "lucide-react";
import { z } from "zod";

import createTypeGuard from "@/lib/createTypeGuard";

const ActionNameSchema = z.enum([
  "apply_affinity_purchase_data",
  "apply_model",
  "autoscale_audience",
  "deliver_audience",
  "set_keywords",
  "set_filters",
  "set_predictors",
  "set_data_source",
  "show_insights",
  "clone_taxonomy_audience",
]);

export type ActionName = z.infer<typeof ActionNameSchema>;

export const ActionNameLabels: Record<ActionName, string> = {
  apply_affinity_purchase_data: "Apply Purchase Based Data",
  apply_model: "Apply Model",
  autoscale_audience: "Autoscale Audience",
  deliver_audience: "Deliver Audience",
  set_keywords: "Apply Keywords",
  set_filters: "Apply Filters",
  set_predictors: "Apply Predictors",
  set_data_source: "Change Data Source",
  show_insights: "Show Insights",
  clone_taxonomy_audience: "Clone Syndicated Audience",
};

export const ActionNameIcons: Record<ActionName, LucideIcon> = {
  apply_affinity_purchase_data: CreditCard,
  apply_model: Sparkles,
  autoscale_audience: TrendingUp,
  deliver_audience: Send,
  set_keywords: Tags,
  set_filters: Filter,
  set_predictors: Sparkles,
  set_data_source: Database,
  show_insights: ChartPie,
  clone_taxonomy_audience: CopyPlus,
};

const ActionDefinitionSchema = z.object({
  actionId: z.string(),
  name: ActionNameSchema,
  description: z.string(),
  probability: z.coerce.number().min(0).max(1), // it's throwing a error related to being string if not coerced
  thread: z.string(),
});

export type ActionDefinition = z.infer<typeof ActionDefinitionSchema>;

export const isActionDefinition = createTypeGuard(ActionDefinitionSchema);

// MARK: Delta types
const KeywordItemSchema = z.object({
  label: z.string(),
  value: z.string(),
});

const KeywordValueSchema = z.union([z.string(), KeywordItemSchema]);

const KeywordsSuggestionSchema = z.array(KeywordValueSchema);

export type KeywordsSuggestion = z.infer<typeof KeywordsSuggestionSchema>;

const TaxonomyAudienceItemSchema = z.object({
  _id: z.string(),
  name: z.string(),
  taxonomy: z.object({
    _id: z.string(),
    nodeId: z.number(),
  }),
});

export type TaxonomyAudiencesSuggestion = z.infer<
  typeof TaxonomyAudienceItemSchema
>;

const TaxonomyAudiencesSuggestionSchema = z.array(TaxonomyAudienceItemSchema);

const DataSourceItemSchema = z.object({
  _id: z.string(),
  name: z.string(),
  index: z.string(),
  samplingRates: z.record(z.string(), z.string()).optional(),
  default: z.boolean().optional(),
  createdAt: z.string(),
  description: z.string().optional(),
  // Optional fields for future-proofing
  updatedAt: z.string().optional(),
});

export type DataSourceSuggestion = z.infer<typeof DataSourceItemSchema>;

const DataSourcesSuggestionSchema = z.array(DataSourceItemSchema);

const CustomAttributeFilterSchema = z.object({
  org_id: z.string(),
  dataset_id: z.string(),
  name: z.string(),
  key: z.string(),
  expected_size: z.coerce.number(),
  org_name: z.string(),
  seed_id: z.string(),
});

const FiltersSuggestionSchema = z.record(
  z.union([z.array(z.string()), z.array(CustomAttributeFilterSchema)])
);

export type FiltersSuggestion = z.infer<typeof FiltersSuggestionSchema>;

const SuggestionSchema = z.union([
  KeywordsSuggestionSchema,
  FiltersSuggestionSchema,
  TaxonomyAudiencesSuggestionSchema,
  DataSourcesSuggestionSchema,
]);

export type Suggestion = z.infer<typeof SuggestionSchema>;

export const ActionDeltaSchema = z.object({
  additions: SuggestionSchema.optional(),
  removals: SuggestionSchema.optional(),
});

export type ActionDelta = z.infer<typeof ActionDeltaSchema>;

const hasSuggestionContent = (suggestion: Suggestion | undefined): boolean => {
  if (!suggestion) return false;
  if (Array.isArray(suggestion)) return suggestion.length > 0;
  return typeof suggestion === "object" && Object.keys(suggestion).length > 0;
};

export const hasDeltaContent = (
  delta: ActionDelta | undefined
): { hasAdditions: boolean; hasRemovals: boolean } => {
  return {
    hasAdditions: hasSuggestionContent(delta?.additions),
    hasRemovals: hasSuggestionContent(delta?.removals),
  };
};

const CommonSchema = z
  .object({
    content: z.string(),
    role: z.enum(["assistant", "user"]),
    displayArea: z.literal("RIGHT_PANEL").optional(),
    highlightField: z.string().optional(),
    conversationTrainingData: z.any().optional(),
    feedback: z.string().optional(),
    acknowledged: z.boolean().optional(),
    hidden: z.boolean().optional(),
    value: z.string().optional(),
    keywordsDiff: z
      .object({
        added: z.array(z.string()),
        removed: z.array(z.string()),
      })
      .optional(),
    // chatbot v2
    actions: z.array(ActionDefinitionSchema).optional(),
    thread: z.string().optional(),
    delta: ActionDeltaSchema.optional(),
    contentType: z.enum(["change_log"]).optional(),
    actionId: z.string().optional(),
    displayThreads: z.array(z.string()).optional(),
    // Won't come from backend but will be used in the frontend
    historyIndex: z.coerce.string().optional(),
    pinned: z.boolean().optional(),
    failed: z.boolean().optional(),
  })
  .passthrough(); // allows backwards compatibility

export type CommonHistoryItem = z.infer<typeof CommonSchema>;

export const isCommon = createTypeGuard(CommonSchema);

export default CommonSchema;
