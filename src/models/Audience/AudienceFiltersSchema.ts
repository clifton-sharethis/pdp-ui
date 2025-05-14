export type AudienceFiltersSchema = Record<
  string,
  string[] | { label: string; value: string }[]
>;
