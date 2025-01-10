import { z } from "zod";

import createTypeGuard from "../../lib/createTypeGuard";

const CommonSchema = z.object({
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
  // Won't come from backend but will be used in the frontend
  historyIndex: z.string().optional(),
  pinned: z.boolean().optional(),
  failed: z.boolean().optional(),
});

export type CommonHistoryItem = z.infer<typeof CommonSchema>;

export const isCommon = createTypeGuard(CommonSchema);

export default CommonSchema;
