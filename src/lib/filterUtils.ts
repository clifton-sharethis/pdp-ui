import { CustomAttributeFilter } from "@/models/Audience";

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
  amex_card: "Amex Card Holder",
  cat_owner: "Cat Owner",
  children_hh: "Children in Household",
  credit_card: "Credit Card Holder",
  dog_owner: "Dog Owner",
  owns_investments: "Owns Investments",
  pet_owner: "Pet Owner",
  premium_amex_card: "Premium Amex Card Holder",
  premium_card: "Premium Credit Card Holder",
  owns_stocks_and_bonds: "Owns Stocks and Bonds",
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
 * @param values - Array of filter values (can be string[] or CustomAttributeFilter[] for custom_attributes)
 * @param disabled - Whether the options should be disabled
 * @returns Array of option objects with label and value
 */
export function createFilterOptions(
  key: string,
  values: string[] | CustomAttributeFilter[],
  disabled: boolean = false
) {
  // Handle custom attributes specially
  if (
    key === "custom_attributes" &&
    Array.isArray(values) &&
    values.length > 0 &&
    typeof values[0] === "object"
  ) {
    return (values as CustomAttributeFilter[]).map((attr) => ({
      value: attr.key,
      label: attr.name,
      disabled,
    }));
  }

  // Handle all other filters
  return (values as string[]).map((value) => ({
    label: getFilterValueLabel(key, value),
    value,
    disabled,
  }));
}

/**
 * Extract display values (keys) from filter values, handling custom attributes
 * @param filterKey - The filter key
 * @param values - The filter values (can be string[] or CustomAttributeFilter[])
 * @returns Array of display values (keys for custom attributes, values for others)
 */
export function getFilterDisplayValues(
  filterKey: string,
  values: string[] | CustomAttributeFilter[]
): string[] {
  if (
    filterKey === "custom_attributes" &&
    Array.isArray(values) &&
    values.length > 0 &&
    typeof values[0] === "object"
  ) {
    return (values as CustomAttributeFilter[]).map((attr) => attr.key);
  }
  return values as string[];
}
