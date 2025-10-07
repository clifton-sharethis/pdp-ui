import React, { useState } from "react";

import PopoverCustomFieldSearchMenuPanel, {
  PopoverCustomFieldSearchMenuPanelProps,
} from "@/components/PopoverCustomFieldSearchMenuPanel";

interface FilterSchemaItem {
  value: string;
  label: string;
  onchange?: (inputValue: string) => void;
}

interface CustomFieldsSearchPopoverProps
  extends Omit<
    PopoverCustomFieldSearchMenuPanelProps,
    "value" | "onChange" | "options" | "children"
  > {
  schema: FilterSchemaItem[];
}

const CustomFieldsSearchPopover: React.FC<CustomFieldsSearchPopoverProps> = ({
  schema,
  ...popoverProps
}) => {
  const [open, setOpen] = useState(false);
  return (
    <PopoverCustomFieldSearchMenuPanel
      {...popoverProps}
      open={open}
      onOpenChange={(open) => {
        setOpen(open);
      }}
      options={schema.map((schemaItem) => ({
        label: schemaItem.label,
        value: schemaItem.value,
        onchange: schemaItem.onchange,
      }))}
    />
  );
};

export default CustomFieldsSearchPopover;
