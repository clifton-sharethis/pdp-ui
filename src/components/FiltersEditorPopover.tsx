import React, { useState } from "react";

import Checkbox from "@/components/Checkbox";
import PopoverMenuPanel, {
  PopoverMenuPanelProps,
} from "@/components/PopoverMenuPanel";

interface FilterEnumValue {
  value: string;
  label: string;
}

interface FilterSchemaItem {
  key: string;
  label: string;
  values: FilterEnumValue[];
}

interface FiltersEditorPopoverProps
  extends Omit<PopoverMenuPanelProps, "value" | "onChange" | "options"> {
  schema: FilterSchemaItem[];
  value?: Record<string, string[]>;
  onChange?: (value: Record<string, string[]>) => void;
}

const FiltersEditorPopover: React.FC<FiltersEditorPopoverProps> = ({
  schema,
  value,
  onChange,
  ...popoverProps
}) => {
  const [selectedFilterType, setSelectedFilterType] = useState<string>();
  const [filterTypeSearch, setFilterTypeSearch] = useState<string>("");

  return (
    <PopoverMenuPanel
      {...popoverProps}
      search={filterTypeSearch}
      onSearchChange={setFilterTypeSearch}
      value={selectedFilterType}
      onChange={setSelectedFilterType}
      options={schema
        .filter((f) =>
          f.key.toLowerCase().includes(popoverProps.search?.toLowerCase() ?? "")
        )
        .map((schemaItem) => ({
          label: schemaItem.label,
          value: schemaItem.key,
          count: value?.[schemaItem.key!]?.length ?? undefined,
          disabled: schemaItem?.values?.length === 0,
          render: ({ value: filterKey }) => {
            const options = schema
              .find((f) => f.key === filterKey)
              ?.values.map((option) => {
                let checkboxLabel;
                let checkboxValue;

                if (typeof option === "string") {
                  checkboxValue = option;
                  checkboxLabel = option;
                } else {
                  checkboxValue = option.value;
                  checkboxLabel = option.label;
                }

                return {
                  label: checkboxLabel,
                  value: checkboxValue,
                };
              });

            const enumValue = value?.[filterKey!];

            return (
              <FilterEnumValueEditor
                value={enumValue}
                options={options}
                onChange={(newEnumValue) =>
                  onChange?.({ ...value, [filterKey!]: newEnumValue })
                }
              />
            );
          },
        }))}
    />
  );
};

interface FilterEnumValueEditorProps {
  value?: string[];
  options?: {
    label: string;
    value: string;
  }[];
  onChange?: (value: string[]) => void;
}

const FilterEnumValueEditor = ({
  value,
  options,
  onChange,
}: FilterEnumValueEditorProps) => {
  return (
    <div className="flex flex-col items-start gap-4 pb-8">
      {options?.map((option) => {
        return (
          <Checkbox
            className="select-none"
            label={option.label}
            checked={value?.includes(option.value) ?? false}
            onChange={(e) =>
              onChange?.(
                e.target.checked
                  ? [...(value ?? []), option.value]
                  : (value ?? []).filter((v) => v !== option.value)
              )
            }
          />
        );
      })}
    </div>
  );
};

export default FiltersEditorPopover;
