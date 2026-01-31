import { transformPredictorAttribute } from "@/lib/predictors";
import { ActionDelta } from "@/models/HistoryItem/Common";

interface PredictorItem {
  label: string;
  value: string;
}

export default function PredictorsChangeDisplay({
  delta,
}: {
  delta: ActionDelta;
}) {
  const additions = toStringArray(delta.additions);
  const removals = toStringArray(delta.removals);

  const allPredictors = [...additions, ...removals];

  return (
    <div className="inline-flex flex-wrap gap-1.5">
      {allPredictors.map((predictor) => (
        <span
          key={predictor}
          className="bg-neutral-500 rounded px-2 py-1 text-small sb text-neutral-200"
        >
          {transformPredictorAttribute(predictor)}
        </span>
      ))}
    </div>
  );
}

// MARK: pure functions
function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") return item;
        if (typeof item === "object" && item && "value" in item)
          return (item as PredictorItem).value;
        return String(item);
      })
      .filter(Boolean);
  }

  if (
    !value ||
    typeof value !== "object" ||
    Object.keys(value).length === 0
  ) {
    return [];
  }

  return [];
}
