import { camelCaseToSnakeCase } from "@/lib/caseUtils";
import { ActionDelta, FiltersSuggestion } from "@/models/HistoryItem/Common";

interface CustomAttributeFilter {
  org_id: string;
  dataset_id: string;
  name: string;
  key: string;
  expected_size: number;
  org_name: string;
  seed_id: string;
}

interface NormalizedFilter {
  key: string;
  values: string[];
}

export default function FiltersChangeDisplay({
  delta,
}: {
  delta: ActionDelta;
}) {
  const additions = delta.additions
    ? normalizeFilterDelta(delta.additions as FiltersSuggestion)
    : {};
  const removals = delta.removals
    ? normalizeFilterDelta(delta.removals as FiltersSuggestion)
    : {};

  const allFilters = { ...additions, ...removals };

  return (
    <div className="flex flex-wrap gap-x-1.5 gap-y-2 items-center">
      {Object.entries(allFilters).map(([key, filter]) => (
        <>
          <span key={`${key}-label`} className="text-mini shrink-0">
            {prettifyFilterKey(key)}:
          </span>
          {filter.values.map((value) => (
            <span
              key={value}
              className="bg-neutral-500 rounded px-2 py-1 text-small sb text-neutral-200"
            >
              {value}
            </span>
          ))}
        </>
      ))}
    </div>
  );
}

// MARK: pure functions
function normalizeFilterDelta(
  filters: FiltersSuggestion
): Record<string, NormalizedFilter> {
  const normalized: Record<string, NormalizedFilter> = {};

  Object.entries(filters).forEach(([key, values]) => {
    const normalizedKey = camelCaseToSnakeCase(key);

    if (
      normalizedKey === "custom_attributes" &&
      Array.isArray(values) &&
      values.length > 0 &&
      typeof values[0] === "object"
    ) {
      // Handle CustomAttributeFilter[]
      const customValues = (values as CustomAttributeFilter[]).map(
        (attr) => attr.name
      );
      normalized[normalizedKey] = { key: normalizedKey, values: customValues };
    } else if (Array.isArray(values)) {
      // Handle string[]
      normalized[normalizedKey] = {
        key: normalizedKey,
        values: values as string[],
      };
    }
  });

  return normalized;
}

function prettifyFilterKey(key: string): string {
  return key
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
