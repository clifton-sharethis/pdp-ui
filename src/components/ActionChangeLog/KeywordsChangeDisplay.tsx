import { prettifyKeyword } from "@/lib/keywordUtils";
import { ActionDelta } from "@/models/HistoryItem/Common";

interface KeywordItem {
  label: string;
  value: string;
}

export default function KeywordsChangeDisplay({
  delta,
}: {
  delta: ActionDelta;
}) {
  const additions = toStringArray(delta.additions);
  const removals = toStringArray(delta.removals);

  const allKeywords = [...additions, ...removals];

  return (
    <div className="inline-flex flex-wrap gap-1.5">
      {allKeywords.map((keyword) => (
        <span
          key={keyword}
          className="bg-neutral-500 rounded px-2 py-1 text-small sb text-neutral-200"
        >
          {prettifyKeyword(keyword)}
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
          return (item as KeywordItem).value;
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
