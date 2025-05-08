import React, { useState } from "react";

import EnumCheckboxesEditor from "@/components/EnumCheckboxesEditor";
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

/**
 * A popover component for editing filters with a dynamic schema.
 *
 * @param {Object} props - The component props
 * @param {FilterSchemaItem[]} props.schema - An array of filter schema items defining available filters
 * @param {Record<string, string[]>} [props.value] - Current selected filter values
 * @param {(value: Record<string, string[]>) => void} [props.onChange] - Callback function when filter values change
 * @returns {React.ReactElement} A PopoverMenuPanel with filter editing capabilities
 */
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
      onClear={(filterKey) => {
        const newValue = { ...value };
        delete newValue[filterKey];
        onChange?.(newValue);
      }}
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
              <EnumCheckboxesEditor
                value={enumValue}
                options={options}
                onChange={(newEnumValue) => {
                  const newValue = { ...value };
                  if (newEnumValue?.length) {
                    newValue[filterKey!] = newEnumValue;
                  } else {
                    delete newValue[filterKey!];
                  }
                  onChange?.(newValue);
                }}
              />
            );
          },
        }))}
    />
  );
};

export default FiltersEditorPopover;
