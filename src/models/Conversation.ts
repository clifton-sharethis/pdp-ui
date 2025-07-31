import { z } from "zod";

import { AudienceSchema } from "./Audience";
import { HistoryItemSchema } from "./HistoryItem";

// Stage got deprecated
const StageSchema = z.object({
  stageId: z.string(),
  stageName: z.string(),
  summary: z.any(),
  history: z.array(HistoryItemSchema),
});

export type Stage = z.infer<typeof StageSchema>;

export const dataSourceSchema = z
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

export const ConversationSchema = z.object({
  _id: z.string(),
  name: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  autogenerateName: z.boolean().optional().default(false),
  audience: AudienceSchema,
  taxonomy: z
    .object({
      _id: z.string().nullable(),
      nodeId: z.number().nullable(),
    })
    .optional(),
  history: z.array(HistoryItemSchema).optional().default([]),
  stages: z.array(StageSchema).optional(),
  userCookie: z.string().optional().default(""),
  dataSource: dataSourceSchema.optional(),
  createdBy: z
    .object({
      _id: z.string(),
      email: z.string(),
      admin: z.boolean().optional(),
    })
    .optional(),
});

export type Conversation = z.infer<typeof ConversationSchema>;
