import { z } from "zod";

import CommonSchema from "./Common";
import ShowGraphSchema from "./Graph";
import SetHistoryItemSchema from "./Set";
import createTypeGuard from "../../lib/createTypeGuard";

const ActionHistoryItemSchema = z.union([
  ShowGraphSchema,
  SetHistoryItemSchema,
]);

export type ActionHistoryItem = z.infer<typeof ActionHistoryItemSchema>;

export const isActionHistoryItem = createTypeGuard(ActionHistoryItemSchema);

export const HistoryItemSchema = z.union([
  ActionHistoryItemSchema,
  CommonSchema,
]);

export const isHistoryItem = createTypeGuard(HistoryItemSchema);

export type HistoryItem = z.infer<typeof HistoryItemSchema>;
