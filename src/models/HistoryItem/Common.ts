import { ChartPie, Database, Filter, Key, LucideIcon } from "lucide-react";
import { z } from "zod";

import createTypeGuard from "@/lib/createTypeGuard";
import { CustomAttributeFilter } from "@/models/Audience";

const ActionNameSchema = z.enum([
  "set_keywords",
  "set_filters",
  "set_predictors",
  "set_data_source",
  "show_insights",
]);

export type ActionName = z.infer<typeof ActionNameSchema>;

export const ActionNameLabels: Record<ActionName, string> = {
  set_keywords: "Apply Keywords",
  set_filters: "Apply Filters",
  set_predictors: "Apply Predictors",
  set_data_source: "Apply Data Source",
  show_insights: "Show Insights",
};

export const ActionNameIcons: Record<ActionName, LucideIcon> = {
  set_keywords: Key,
  set_filters: Filter,
  set_predictors: ChartPie,
  set_data_source: Database,
  show_insights: ChartPie,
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
// A delta can represent either:
// - Keyword changes: additions/removals are string[]
// - Filter changes: additions/removals are Record<string, string[]>
//   - custom_attributes can use string[] or CustomAttributeFilter[]

export interface ActionDelta {
  additions?: string[] | Record<string, string[] | CustomAttributeFilter[]>;
  removals?: string[] | Record<string, string[] | CustomAttributeFilter[]>;
}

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
    suggestedAdditions: z.record(z.any()).optional(),
    suggestedRemovals: z.record(z.any()).optional(),
    // Won't come from backend but will be used in the frontend
    historyIndex: z.coerce.string().optional(),
    pinned: z.boolean().optional(),
    failed: z.boolean().optional(),
  })
  .passthrough(); // allows backwards compatibility

export type CommonHistoryItem = z.infer<typeof CommonSchema>;

export const isCommon = createTypeGuard(CommonSchema);

export default CommonSchema;
