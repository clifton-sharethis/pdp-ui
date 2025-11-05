import { ChartPie, Filter, Key, LucideIcon } from "lucide-react";
import { z } from "zod";

import createTypeGuard from "@/lib/createTypeGuard";

const ActionNameSchema = z.enum([
  "set_keywords",
  "set_filters",
  "set_predictors",
  "show_insights",
]);

export type ActionName = z.infer<typeof ActionNameSchema>;

export const ActionNameLabels: Record<ActionName, string> = {
  set_keywords: "Apply Keywords",
  set_filters: "Apply Filters",
  set_predictors: "Apply Predictors",
  show_insights: "Show Insights",
};

export const ActionNameIcons: Record<ActionName, LucideIcon> = {
  set_keywords: Key,
  set_filters: Filter,
  set_predictors: ChartPie,
  show_insights: ChartPie,
};

const ActionDefinitionSchema = z.object({
  action_id: z.string(),
  name: ActionNameSchema,
  description: z.string(),
  probability: z.coerce.number().min(0).max(1), // it's throwing a error related to being string if not coerced
  thread: z.string(),
});

export type ActionDefinition = z.infer<typeof ActionDefinitionSchema>;

export const isActionDefinition = createTypeGuard(ActionDefinitionSchema);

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
    actions: z.array(ActionDefinitionSchema).optional(),
    // Won't come from backend but will be used in the frontend
    historyIndex: z.string().optional(),
    pinned: z.boolean().optional(),
    failed: z.boolean().optional(),
  })
  .passthrough(); // allows backwards compatibility

export type CommonHistoryItem = z.infer<typeof CommonSchema>;

export const isCommon = createTypeGuard(CommonSchema);

export default CommonSchema;
