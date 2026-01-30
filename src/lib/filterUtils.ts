import { countryIsoA2ToName } from "./valueFormatters";

export const filterLabels = {
  ages: "Age",
  countries: "Country",
  dwelling_types: "Dwelling Type",
  education: "Education",
  genders: "Gender",
  home_owner: "Home Ownership",
  household_incomes: "Household Income",
  incomes: "Income",
  marital_statuses: "Marital Status",
  net_worths: "Net Worth",
  occupation_categories: "Occupation",
  political_parties: "Political Party",
  custom_attributes: "Custom Attributes",
};

export type FilterLabelKey = keyof typeof filterLabels;

export const unsortedFilters = new Set<string>([
  "ages",
  "household_incomes",
  "incomes",
  "net_worths",
  "education",
]);

/**
 * Get the display label for a filter key
 * @param key - The filter key (e.g., "countries", "dwelling_types")
 * @returns The proper display label (e.g., "Country", "Dwelling Type")
 */
export function getFilterLabel(key: string): string {
  return (
    filterLabels[key as FilterLabelKey] ||
    key
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  );
}

/**
 * Get the display label for a filter value
 * @param key - The filter key
 * @param value - The filter value
 * @returns The proper display label for the value
 */
export function getFilterValueLabel(key: string, value: string): string {
  if (key === "countries") {
    return countryIsoA2ToName(value);
  }
  return value;
}

/**
 * Create filter schema options with proper labels
 * @param key - The filter key
 * @param values - Array of filter values
 * @param disabled - Whether the options should be disabled
 * @returns Array of option objects with label and value
 */
export function createFilterOptions(
  key: string,
  values: string[],
  disabled: boolean = false
) {
  return values.map((value) => ({
    label: getFilterValueLabel(key, value),
    value,
    disabled,
  }));
}
