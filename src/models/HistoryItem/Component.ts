import { z } from "zod";

import createTypeGuard from "../../lib/createTypeGuard";

const ComponentTypesSchema = z.enum([
  "SELECT",
  "MULTI_SELECT",
  "FREEFORM_MULTI_SELECT",
  "TEXT_INPUT",
]);

export const SelectSchema = z.object({
  component: z.literal(ComponentTypesSchema.Values.SELECT),
  enum: z.array(z.string()),
  action: z.string(),
});

export const isSelect = createTypeGuard(SelectSchema);

export const MultiSelectSchema = z.object({
  component: z.literal(ComponentTypesSchema.Values.MULTI_SELECT),
  enum: z.array(z.string()),
});

export const isMultiSelect = createTypeGuard(MultiSelectSchema);

export const FreeformMultiSelectSchema = z.object({
  component: z.literal(ComponentTypesSchema.Values.FREEFORM_MULTI_SELECT),
  enum: z.array(z.string()).optional(),
});

export const isFreeformMultiSelect = createTypeGuard(FreeformMultiSelectSchema);

export const TextInputSchema = z.object({
  component: z.literal(ComponentTypesSchema.Values.TEXT_INPUT),
});

export const isTextInput = createTypeGuard(TextInputSchema);

export default ComponentTypesSchema;
