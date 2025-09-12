import { useQuery } from "@tanstack/react-query";
import { Filter, ListFilterPlus } from "lucide-react";
import React from "react";

import Card, { CardProps } from "@/components/Card";
import FiltersEditorPopover from "@/components/FiltersEditorPopover";
import SingleFilterEditor from "@/components/SingleFilterEditor";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { useIsCurrentAudiencePublicTaxonomy } from "@/hooks/useIsCurrentAudiencePublicTaxonomy";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { createFilterOptions, getFilterLabel } from "@/lib/filterUtils";
import { API } from "@/lib/services/api";
import filtersFeatureFlagMap from "@/lib/services/filters-feature-flag-map";

interface FilterCardProps extends Omit<CardProps, "children" | "label"> {
  value?: Record<string, string[]>;
  onChange?: (newValue?: Record<string, string[]>) => void;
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
  const featureFlags = useOrganizationFeatureFlags();
  const { isPublicTaxonomy } = useIsCurrentAudiencePublicTaxonomy();

  function isFilterEnabled(filterKey: string) {
    const result = Object.entries(filtersFeatureFlagMap).some(
      ([groupKey, groupFilterKeys]) =>
        featureFlags[groupKey] === true && groupFilterKeys.includes(filterKey)
    );
    return result;
  }

  const { data: { organization: currentOrganization } = {} } =
    useCurrentOrganization();

  function restrictFilterValues(key: string, values: string[]) {
    if (
      key === "countries" &&
      currentOrganization?.audienceFeatures?.hasCountryRestrictions
    ) {
      return currentOrganization.audienceFeatures.allowedCountries;
    }
    return values;
  }

  const { data: audienceFiltersSchema } = useQuery({
    queryKey: ["conversations", "audience", "filters", "schema"],
    queryFn: () => API.getAudienceFiltersSchema(),
    enabled: Object.values(featureFlags).some((flag) => flag === true),
    select: (data) =>
      Object.entries(data)
        .filter(
          ([key]) =>
            key !== "filters" && (isFilterEnabled(key) || value?.[key]?.length)
        )
        .map(([key, values]) => {
          const restrictedValues = isFilterEnabled(key)
            ? restrictFilterValues(key, values)
            : (value?.[key] ?? []);

          return {
            key,
            label: getFilterLabel(key),
            options: createFilterOptions(
              key,
              restrictedValues,
              !isFilterEnabled(key)
            ),
            disabled: !isFilterEnabled(key),
          };
        }),
  });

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
                    schema={audienceFiltersSchema}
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
            const schema = audienceFiltersSchema.find(
              (filter) => filter.key === filterKey
            );

            return (
              <SingleFilterEditor
                key={filterKey}
                schema={schema}
                value={filterValue}
                disabled={isPublicTaxonomy}
                onChange={(newFilterValue) => {
                  const newValue = {
                    ...value,
                    [filterKey]: newFilterValue!,
                  };
                  if (!newFilterValue?.length) {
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
