import { useQuery } from "@tanstack/react-query";

import useCurrentOrganizationUntransformed from "@/hooks/useCurrentOrganizationUntransformed";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import {
  createFilterOptions,
  getFilterLabel,
  unsortedFilters,
} from "@/lib/filterUtils";
import { API } from "@/lib/services/api";
import filtersFeatureFlagMap from "@/lib/services/filters-feature-flag-map";
import { AudienceFilters } from "@/models/Audience";

export function useAudienceFiltersSchema(value?: AudienceFilters) {
  const featureFlags = useOrganizationFeatureFlags();
  const { data: { organization: currentOrganization } = {} } =
    useCurrentOrganizationUntransformed();

  function isFilterEnabled(filterKey: string) {
    const result = Object.entries(filtersFeatureFlagMap).some(
      ([groupKey, groupFilterKeys]) =>
        featureFlags[groupKey] === true && groupFilterKeys.includes(filterKey)
    );
    return result;
  }

  function restrictFilterValues(key: string, values: string[]) {
    if (
      key === "countries" &&
      currentOrganization?.audience_features?.has_country_restrictions
    ) {
      return currentOrganization.audience_features.allowed_countries || [];
    }
    return values;
  }

  return useQuery({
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

          // Build base options
          let options = createFilterOptions(
            key,
            restrictedValues,
            !isFilterEnabled(key)
          );

          // Special-case countries: pin "Global" at the top and keep the rest alphabetical
          // Disable downstream sorting so our custom ordering is preserved.
          let sortOptions = !unsortedFilters.has(key);
          if (key === "countries") {
            sortOptions = false;
            const globalOption = options.find((opt) => opt.value === "Global");
            const otherOptions = options
              .filter((opt) => opt.value !== "Global")
              .sort((a, b) =>
                (a.label ?? a.value).localeCompare(b.label ?? b.value)
              );
            options = globalOption
              ? [globalOption, ...otherOptions]
              : otherOptions;
          }

          return {
            key,
            label: getFilterLabel(key),
            options,
            disabled: !isFilterEnabled(key),
            sortOptions,
          };
        }),
  });
}
