import { z } from "zod";

import createTypeGuard from "@/lib/createTypeGuard";

import CommonSchema from "./Common";
import ShowGraphSchema from "./Graph";

export const HistoryItemSchema = z.union([ShowGraphSchema, CommonSchema]);

export const isHistoryItem = createTypeGuard(HistoryItemSchema);

export type HistoryItem = z.infer<typeof HistoryItemSchema>;
