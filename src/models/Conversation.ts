import { z } from "zod";

import { AudienceSchema } from "./Audience";
import { HistoryItemSchema } from "./HistoryItem";
import { ActionDeltaSchema } from "./HistoryItem/Common";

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
  suggestions: z.record(z.string(), ActionDeltaSchema).optional(),
  insights: z
    .record(
      z.string(), // organization ID
      z.array(
        z.object({
          value: z.string(),
          metric: z.string().optional(),
          viewMode: z.string().optional(),
          sortBy: z.string().optional(),
          sortDir: z.string().optional(),
          title: z.string().optional(),
          description: z.string().optional(),
          interval: z.string().optional(),
          selectedKeys: z.array(z.string()).optional(),
        })
      )
    )
    .optional(),
});

export const ConversationReplySchema = z.object({
  content: z.string().optional(),
  thread: z.string().optional(),
});

export type Conversation = z.infer<typeof ConversationSchema>;
export type ConversationReply = z.infer<typeof ConversationReplySchema>;
