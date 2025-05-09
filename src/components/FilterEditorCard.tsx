import { Filter, ListFilterPlus } from "lucide-react";
import React, { useEffect, useState } from "react";

import EditorCard, { EditorCardProps } from "@/components/EditorCard";
import FiltersEditorPopover from "@/components/FiltersEditorPopover";
import SingleFilterEditor from "@/components/SingleFilterEditor";
import filters from "@/mock-data/filters";

interface FilterEditorCardProps
  extends Omit<EditorCardProps, "actions" | "children" | "label"> {
  value?: Record<string, string[]>;
  onChange?: (newValue?: Record<string, string[]>) => void;
}

/**
 * A component for editing and managing filters displayed in a card.
 *
 * @component
 * @param {Object} props - The component properties
 * @param {Record<string, string[]>} props.filter - The current filter configuration
 * @param {(filter: Record<string, string[]>) => void} props.setFilter - Function to update the filter configuration
 * @param {EditorCardProps} props.editorCardProps - Additional editor card properties
 *
 * @returns {React.ReactElement}
 */
const FilterEditorCard: React.FC<FilterEditorCardProps> = ({
  value: sourceValue,
  onChange,
  ...editorCardProps
}) => {
  const [value, setValue] = useState(sourceValue);

  useEffect(() => {
    setValue(sourceValue);
  }, [sourceValue]);

  return (
    <EditorCard
      {...editorCardProps}
      label="Filters"
      icon={<Filter size={16} />}
      tooltip="Add filters to your audience"
      actions={[
        {
          id: "add-filter",
          label: "Add Filter",
          icon: <ListFilterPlus size={16} />,
          wrapper: (button) => (
            <FiltersEditorPopover
              className="h-[400px]"
              trigger={button}
              value={value}
              onChange={onChange}
              schema={filters.map((filter) => ({
                key: filter.category.key,
                label: filter.category.label,
                values: filter.values.map((value) => ({
                  value: typeof value === "string" ? value : value.name,
                  label: typeof value === "string" ? value : value.label,
                })),
              }))}
            />
          ),
        },
      ]}
    >
      {Object.entries(value || {}).length > 0 ? (
        <div className="flex flex-row gap-2 flex-wrap">
          {Object.entries(value || {}).map(([filterKey, filterValue]) => {
            const mockSchema = filters.find(
              (filter) => filter.category.key === filterKey
            );
            const schema = {
              key: filterKey,
              label: mockSchema?.category.label,
              options: mockSchema?.values.map((value) => ({
                value: typeof value === "string" ? value : value.name,
                label: typeof value === "string" ? value : value.label,
              })),
            };

            return (
              <SingleFilterEditor
                key={filterKey}
                schema={schema}
                value={filterValue}
                onChange={(newFilterValue) =>
                  onChange?.({
                    ...value,
                    [filterKey]: newFilterValue,
                  })
                }
              />
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-gray-500">No Filters</p>
      )}
    </EditorCard>
  );
};

export default FilterEditorCard;
