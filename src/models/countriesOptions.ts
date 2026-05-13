/**
 * Region presets for contextual similarity (stored on the model as `countries`: ISO-style codes).
 */

export const COUNTRIES_OPTIONS = [
  // {
  //   label: "Global",
  //   value: ["all"],
  // },
  {
    label: "United States - US",
    value: ["US"],
  },
  // {
  //   label: "United Kingdom - GB",
  //   value: ["GB"],
  // },
  // {
  //   label: "European Union - EU",
  //   value: [
  //     "BE",
  //     "EL",
  //     "LT",
  //     "PT",
  //     "BG",
  //     "ES",
  //     "LU",
  //     "RO",
  //     "CZ",
  //     "FR",
  //     "HU",
  //     "SI",
  //     "DK",
  //     "HR",
  //     "MT",
  //     "SK",
  //     "DE",
  //     "IT",
  //     "NL",
  //     "FI",
  //     "EE",
  //     "CY",
  //     "AT",
  //     "SE",
  //     "IE",
  //     "LV",
  //     "PL",
  //     "IS",
  //     "NO",
  //     "LI",
  //     "CH",
  //   ],
  // },
] as const;

export type CountryRegionPreset = (typeof COUNTRIES_OPTIONS)[number];

/** Options shaped for react-select (`value` must be a scalar). */
export type RegionSelectOption = {
  label: string;
  value: string;
  codes: string[];
};

export function buildRegionSelectOptions(): RegionSelectOption[] {
  return COUNTRIES_OPTIONS.map((o) => ({
    label: o.label,
    value: o.label,
    codes: [...o.value],
  }));
}

function sameCodeSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

function trimCodes(countries: string[]): string[] {
  return countries.map((x) => x.trim()).filter(Boolean);
}

export function findRegionSelectValue(
  countries: string[],
  options: RegionSelectOption[]
): RegionSelectOption | null {
  const codes = trimCodes(countries);
  return options.find((o) => sameCodeSet(o.codes, codes)) ?? null;
}
