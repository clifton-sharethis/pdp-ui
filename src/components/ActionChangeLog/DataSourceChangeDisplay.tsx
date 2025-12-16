import { ActionDelta, DataSourceSuggestion } from "@/models/HistoryItem/Common";

export default function DataSourceChangeDisplay({
  delta,
}: {
  delta: ActionDelta;
}) {
  const datasource = extractDataSource(delta.additions);

  if (!datasource) {
    return (
      <div className="flex flex-col gap-2">
        <span className="text-p">Data source updated</span>
      </div>
    );
  }

  return (
    <span className="bg-neutral-500 rounded px-2 py-1 text-small sb text-neutral-200 w-fit">
      {datasource.name}
    </span>
  );
}

// MARK: pure functions
function extractDataSource(value: unknown): DataSourceSuggestion | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const firstItem = value[0];

  if (
    typeof firstItem === "object" &&
    firstItem !== null &&
    "_id" in firstItem &&
    "name" in firstItem
  ) {
    return firstItem as DataSourceSuggestion;
  }

  return null;
}
