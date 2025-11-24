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

export const DeliverySchema = z.object({
  _id: z.string().optional(),
  status: z.enum(["active", "archived"]),
  datasphere_id: z.string().optional(),
  destinations: z
    .array(
      z.object({
        _id: z.string(),
        name: z.string(),
        slug: z.string(),
      })
    )
    .optional(),
  countries: z.array(z.string()).optional(),
  api_integration_fields: z.record(z.string(), z.any()).optional(),
  created_at: z.string(),
  updated_at: z.string().optional(),
  created_by: z
    .object({
      _id: z.string(),
      email: z.string(),
    })
    .optional(),
  updated_by: z
    .object({
      _id: z.string(),
      email: z.string(),
    })
    .optional(),
});

export type Delivery = z.infer<typeof DeliverySchema>;

export const ConversationSchema = z.object({
  _id: z.string(),
  name: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  autogenerateName: z.boolean().optional().default(false),
  audience: AudienceSchema,
  taxonomy: z.preprocess(
    (val) => (val === "" || val === null ? undefined : val),
    z
      .object({
        _id: z.string().nullable(),
        nodeId: z.number().nullable(),
      })
      .optional()
  ),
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
  deliveries: z.record(z.string(), DeliverySchema).optional().default({}),
  suggestions: z
    .record(
      z.string(),
      z.object({
        additions: z.union([
          z.array(z.string()),
          z.record(z.string(), z.array(z.any())),
        ]),
        removals: z.union([
          z.array(z.string()),
          z.record(z.string(), z.array(z.any())),
        ]),
      })
    )
    .optional(),
});

export const ConversationReplySchema = z.object({
  content: z.string().optional(),
  thread: z.string().optional(),
});

export type Conversation = z.infer<typeof ConversationSchema>;
export type ConversationReply = z.infer<typeof ConversationReplySchema>;
