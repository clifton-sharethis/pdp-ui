import { Filter, ListFilterPlus } from "lucide-react";
import React, { useMemo } from "react";
import { toast } from "sonner";

import Card, { CardProps } from "@/components/Card";
import FiltersEditorPopover from "@/components/FiltersEditorPopover";
import SingleFilterEditor from "@/components/SingleFilterEditor";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { useAudienceFiltersSchema } from "@/hooks/useAudienceFiltersSchema";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useCurrentOrganizationUntransformed from "@/hooks/useCurrentOrganizationUntransformed";
import { useIsCurrentAudiencePublicTaxonomy } from "@/hooks/useIsCurrentAudiencePublicTaxonomy";
import { AudienceFilters, CustomAttributeFilter } from "@/models/Audience";

import { SectionHeaderAction } from "./SectionHeader";

interface FilterCardProps extends Omit<CardProps, "children" | "label"> {
  value?: AudienceFilters;
  onChange?: (newValue?: AudienceFilters) => void;
}

/**
 * A component for editing and managing filters displayed in a card.
 *
 * @component
 * @param {Object} props - The component properties
 * @param {Record<string, string[]>} props.value - The current filter configuration
 * @param {(value: Record<string, string[]>) => void} props.onChange - Function to update the filter configuration
 * @param {EditorCardProps} props.editorCardProps - Additional editor card properties
 *
 * @returns {React.ReactElement}
 */
const FilterCard: React.FC<FilterCardProps> = ({
  value,
  onChange,
  ...editorCardProps
}) => {
  const { isPublicTaxonomy } = useIsCurrentAudiencePublicTaxonomy();
  const conversationQuery = useCurrentConversation();
  const confirm = useConfirmDialog();

  const { data: audienceFiltersSchema } = useAudienceFiltersSchema(value);

  const { data: { organization: currentOrganization } = {} } =
    useCurrentOrganizationUntransformed();

  const customAttributesFilter = useMemo(() => {
    if (!currentOrganization?.custom_attributes || !conversationQuery.data)
      return null;

    if (conversationQuery.data.dataSource?.name !== "Predactiv") {
      return null;
    }

    const customAttributeValues = Object.values(
      currentOrganization.custom_attributes
    );
    if (customAttributeValues.length === 0) return null;

    return {
      key: "custom_attributes",
      label: "Custom Attributes",
      options: customAttributeValues.map((attr) => ({
        value: attr.key,
        label: attr.name,
        disabled: false,
      })),
      disabled: false,
      sortOptions: true,
    };
  }, [currentOrganization?.custom_attributes, conversationQuery]);

  const allFiltersSchema = useMemo(() => {
    const filters = [...(audienceFiltersSchema || [])];
    if (customAttributesFilter) {
      filters.push(customAttributesFilter);
    }
    return filters;
  }, [audienceFiltersSchema, customAttributesFilter]);

  const handleClearAll = () => {
    if (!value || Object.keys(value).length === 0) {
      toast.info("No filters to clear");
      return;
    }

    confirm({
      title: "Clear all filters",
      description:
        "Are you sure you want to clear all filters? This action cannot be undone.",
      onConfirm: () => {
        // Preserve Global for countries as a special case
        onChange?.({ countries: ["Global"] });
        toast.success("All filters cleared");
      },
    });
  };

  const hasFilters = value && Object.keys(value).length > 0;

  if (!audienceFiltersSchema) return null;

  return (
    <Card
      {...editorCardProps}
      label="Filters"
      icon={<Filter size={16} />}
      tooltip="Add filters to your audience"
      actions={
        !isPublicTaxonomy
          ? [
              ...(hasFilters
                ? ([
                    {
                      id: "clear-all",
                      label: "Clear All",
                      onClick: handleClearAll,
                      variant: "link-royal",
                    },
                  ] as SectionHeaderAction[])
                : []),
              {
                id: "add-filter",
                label: "Add Filter",
                icon: <ListFilterPlus size={16} />,
                wrapper: (button) => (
                  <FiltersEditorPopover
                    className="h-full sm:h-96"
                    trigger={button}
                    value={value}
                    onChange={onChange}
                    schema={allFiltersSchema}
                  />
                ),
              },
            ]
          : []
      }
    >
      {Object.entries(value || {}).length > 0 ? (
        <div className="flex flex-row gap-2 flex-wrap">
          {Object.entries(value || {}).map(([filterKey, filterValue]) => {
            if (
              filterKey === "custom_attributes" &&
              Array.isArray(filterValue) &&
              filterValue.length === 0
            ) {
              return null;
            }

            const schema = allFiltersSchema.find(
              (filter) => filter.key === filterKey
            );

            let singleFilterValue: string[];
            if (
              filterKey === "custom_attributes" &&
              Array.isArray(filterValue)
            ) {
              singleFilterValue = (filterValue as CustomAttributeFilter[]).map(
                (attr) => attr.key
              );
            } else {
              singleFilterValue = filterValue as string[];
            }

            return (
              <SingleFilterEditor
                key={filterKey}
                schema={schema}
                value={singleFilterValue}
                disabled={isPublicTaxonomy}
                onChange={(newFilterValue) => {
                  let toSetValue:
                    | string[]
                    | CustomAttributeFilter[]
                    | undefined;

                  if (
                    filterKey === "custom_attributes" &&
                    newFilterValue &&
                    currentOrganization?.custom_attributes
                  ) {
                    const customAttributeValues = Object.values(
                      currentOrganization.custom_attributes
                    );
                    toSetValue = newFilterValue
                      .map((key) => {
                        const attr = customAttributeValues.find(
                          (ca) => ca.key === key
                        );
                        if (!attr) {
                          return null;
                        }
                        return {
                          org_id: attr.org_id,
                          dataset_id: attr.dataset_id,
                          name: attr.name,
                          key: attr.key,
                          expected_size: attr.expected_size,
                          org_name: attr.org_name,
                          seed_id: attr.seed_id,
                        };
                      })
                      .filter(
                        (attr): attr is CustomAttributeFilter => attr !== null
                      );
                  } else {
                    toSetValue = newFilterValue;
                  }

                  const newValue = {
                    ...value,
                    [filterKey]: toSetValue,
                  } as AudienceFilters;
                  if (!toSetValue?.length) {
                    delete newValue?.[filterKey];
                  }
                  onChange?.(newValue);
                }}
              />
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-gray-500 select-none">No Filters</p>
      )}
    </Card>
  );
};

export default FilterCard;
