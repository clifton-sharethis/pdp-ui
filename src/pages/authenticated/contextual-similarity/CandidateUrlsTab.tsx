import { useMemo, useState } from "react";
import type React from "react";

import Button from "@/components/ui/ShadcnButton";
import { cn } from "@/lib/utils";
import type {
  CandidateUrlItem,
  ContextualSimilarityDetailForm,
} from "@/models/ContextualSimilarityModel";

import { ContextualSimilarityDeliveryModal } from "./ContextualSimilarityDeliveryModal";

export type { CandidateUrlItem };

const SCORE_TO_LABEL = {
  EXACT_MATCH: "Exact Match",
  HIGH_SIMILARITY: "High Similarity",
  MEDIUM_SIMILARITY: "Medium Similarity",
  LOW_SIMILARITY: "Low Similarity",
} as const;

type MatchType = keyof typeof SCORE_TO_LABEL;
type SortKey = "canonicalUrl" | "matchType" | "users" | "events";
type SortDirection = "asc" | "desc";

type SortState = { key: SortKey; direction: SortDirection } | null;

function toMatchType(score: number): MatchType {
  if (score === 1) return "EXACT_MATCH";
  if (score >= 0.6) return "HIGH_SIMILARITY";
  if (score >= 0.5) return "MEDIUM_SIMILARITY";
  return "LOW_SIMILARITY";
}

function fmtPct(v: number) {
  return `${(v * 100).toFixed(1)}%`;
}

function getMatchTypeRank(type: MatchType) {
  if (type === "EXACT_MATCH") return 4;
  if (type === "HIGH_SIMILARITY") return 3;
  if (type === "MEDIUM_SIMILARITY") return 2;
  return 1;
}

function exportSelectedCsv(rows: CandidateUrlItem[], selectedUrls: string[]) {
  const selected = rows.filter((r) => selectedUrls.includes(r.canonicalUrl));
  const sorted = [...selected].sort((a, b) =>
    a.score === b.score ? b.users - a.users : b.score - a.score
  );

  const header = [
    "canonicalUrl",
    "matchType",
    "score",
    "users",
    "usersPct",
    "events",
    "eventsPct",
  ];

  const lines = sorted.map((r) =>
    [
      r.canonicalUrl,
      SCORE_TO_LABEL[toMatchType(r.score)],
      r.score,
      r.users,
      r.usersPct,
      r.events,
      r.eventsPct,
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",")
  );

  const csv = [header.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `candidate-urls-${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function CandidateUrlsTab({
  modelId,
  candidateUrls,
  selectedUrls,
  onSelectedUrlsChange,
  detailForm,
  setDetailForm,
  selectionLocked = false,
}: {
  modelId: string;
  candidateUrls: CandidateUrlItem[];
  selectedUrls: string[];
  onSelectedUrlsChange: (urls: string[]) => void;
  detailForm: ContextualSimilarityDetailForm;
  setDetailForm: React.Dispatch<
    React.SetStateAction<ContextualSimilarityDetailForm | null>
  >;
  /** When true, selection cannot be changed and Deliver is disabled. */
  selectionLocked?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [sortState, setSortState] = useState<SortState>(null);
  const [deliveryOpen, setDeliveryOpen] = useState(false);

  const filteredAndSorted = useMemo(() => {
    const filtered = candidateUrls.filter((row) => {
      const bySearch = row.canonicalUrl
        .toLowerCase()
        .includes(search.toLowerCase());
      return bySearch;
    });

    const rows = [...filtered];

    // Default ordering: group by match type, then users desc inside each group.
    if (!sortState) {
      rows.sort((a, b) => {
        const typeDiff =
          getMatchTypeRank(toMatchType(b.score)) -
          getMatchTypeRank(toMatchType(a.score));
        if (typeDiff !== 0) return typeDiff;
        return b.users - a.users;
      });
      return rows;
    }

    const dir = sortState.direction === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      const typeDiff =
        getMatchTypeRank(toMatchType(b.score)) -
        getMatchTypeRank(toMatchType(a.score));

      if (sortState.key === "canonicalUrl") {
        if (typeDiff !== 0) return typeDiff;
        return a.canonicalUrl.localeCompare(b.canonicalUrl) * dir;
      }
      if (sortState.key === "matchType") {
        const orderedTypeDiff =
          (getMatchTypeRank(toMatchType(a.score)) -
            getMatchTypeRank(toMatchType(b.score))) *
          dir;
        if (orderedTypeDiff !== 0) return orderedTypeDiff;
        return (b.users - a.users) * dir;
      }
      // For numeric columns: always keep match-type groups first.
      if (typeDiff !== 0) return typeDiff;
      if (sortState.key === "users") return (a.users - b.users) * dir;
      if (sortState.key === "events") return (a.events - b.events) * dir;
      return 0;
    });

    return rows;
  }, [candidateUrls, search, sortState]);

  const selectedSet = useMemo(() => new Set(selectedUrls), [selectedUrls]);
  /** URLs with score === 1 (exact match row label). */
  const exactMatchUrls = useMemo(
    () =>
      candidateUrls
        .filter((r) => toMatchType(r.score) === "EXACT_MATCH")
        .map((r) => r.canonicalUrl),
    [candidateUrls]
  );
  const hasExactMatch = exactMatchUrls.length > 0;

  /** All URLs with score ≥ 0.6 (exact match + non-exact high). Selecting this preset selects the full high bucket. */
  const highSimilarityUrls = useMemo(
    () =>
      candidateUrls.filter((r) => r.score >= 0.6).map((r) => r.canonicalUrl),
    [candidateUrls]
  );
  /** Non-exact rows in the high band (0.6 ≤ score < 1) — preset is disabled if this set is empty. */
  const highSimilarityExclusiveUrls = useMemo(
    () =>
      candidateUrls
        .filter((r) => toMatchType(r.score) === "HIGH_SIMILARITY")
        .map((r) => r.canonicalUrl),
    [candidateUrls]
  );
  const hasNonExactHighSimilarity = highSimilarityExclusiveUrls.length > 0;
  const allUrls = useMemo(
    () => candidateUrls.map((r) => r.canonicalUrl),
    [candidateUrls]
  );

  const isActionActive = (urls: string[]) =>
    urls.length > 0 && urls.every((u) => selectedSet.has(u));

  const isExactActionActive = hasExactMatch && isActionActive(exactMatchUrls);
  const isHighActionActive =
    hasNonExactHighSimilarity && isActionActive(highSimilarityUrls);
  const isAllActionActive = isActionActive(allUrls);
  const isClearActionActive = selectedUrls.length === 0;
  const selectedRows = useMemo(
    () => candidateUrls.filter((r) => selectedSet.has(r.canonicalUrl)),
    [candidateUrls, selectedSet]
  );

  const selectedEvents = useMemo(
    () => selectedRows.reduce((acc, r) => acc + r.events, 0),
    [selectedRows]
  );

  const allVisibleSelected =
    filteredAndSorted.length > 0 &&
    filteredAndSorted.every((r) => selectedSet.has(r.canonicalUrl));

  const handleSortClick = (key: SortKey) => {
    setSortState((prev) => {
      if (!prev || prev.key !== key) {
        return { key, direction: "desc" };
      }
      if (prev.direction === "desc") {
        return { key, direction: "asc" };
      }
      return null; // third state: no explicit sort -> fallback to default
    });
  };

  const sortIndicator = (key: SortKey) => {
    if (!sortState || sortState.key !== key) return "↕";
    return sortState.direction === "asc" ? "↑" : "↓";
  };

  const toggleOne = (url: string) => {
    if (selectionLocked) return;
    if (selectedSet.has(url)) {
      onSelectedUrlsChange(selectedUrls.filter((u) => u !== url));
      return;
    }
    onSelectedUrlsChange([...selectedUrls, url]);
  };

  const toggleAllVisible = () => {
    if (selectionLocked) return;
    if (allVisibleSelected) {
      const visibleSet = new Set(filteredAndSorted.map((r) => r.canonicalUrl));
      onSelectedUrlsChange(selectedUrls.filter((u) => !visibleSet.has(u)));
      return;
    }
    const merged = new Set(selectedUrls);
    filteredAndSorted.forEach((r) => merged.add(r.canonicalUrl));
    onSelectedUrlsChange(Array.from(merged));
  };

  const selectByMatch = (type: MatchType) => {
    if (selectionLocked) return;
    if (type === "EXACT_MATCH") {
      if (!hasExactMatch) return;
      onSelectedUrlsChange(exactMatchUrls);
      return;
    }
    if (type === "HIGH_SIMILARITY") {
      if (!hasNonExactHighSimilarity) return;
      onSelectedUrlsChange(highSimilarityUrls);
      return;
    }
    onSelectedUrlsChange(
      candidateUrls
        .filter((r) => toMatchType(r.score) === type)
        .map((r) => r.canonicalUrl)
    );
  };

  const selectAll = () => {
    if (selectionLocked) return;
    // Reset selection first, then apply action.
    onSelectedUrlsChange(allUrls);
  };

  const clearSelection = () => {
    if (selectionLocked) return;
    onSelectedUrlsChange([]);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border bg-white">
      <div className="shrink-0 space-y-3 border-b p-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by URL"
          className="input max-w-md"
        />
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="text-sm text-neutral-300">
            <span className="font-semibold text-neutral-100">
              {selectedUrls.length} of {candidateUrls.length} URLs selected
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-neutral-400 mr-1">
              Select by Score:
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={selectionLocked}
              onClick={clearSelection}
              className={cn(
                isClearActionActive &&
                  "bg-royal text-white border-royal hover:bg-royal"
              )}
              title={
                selectionLocked ? "Selection locked" : "Clear selection"
              }
            >
              clear
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={selectionLocked || !hasExactMatch}
              onClick={() => selectByMatch("EXACT_MATCH")}
              className={cn(
                isExactActionActive &&
                  "bg-royal text-white border-royal hover:bg-royal"
              )}
              title={
                selectionLocked
                  ? "Selection locked"
                  : !hasExactMatch
                    ? "No exact matches"
                    : "Match score = 1"
              }
            >
              exact match ({exactMatchUrls.length})
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={selectionLocked || !hasNonExactHighSimilarity}
              onClick={() => selectByMatch("HIGH_SIMILARITY")}
              className={cn(
                isHighActionActive &&
                  "bg-royal text-white border-royal hover:bg-royal"
              )}
              title={
                selectionLocked
                  ? "Selection locked"
                  : !hasNonExactHighSimilarity
                    ? "No scores 60–99%"
                    : "Score ≥ 60%"
              }
            >
              high similarity ({highSimilarityUrls.length})
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={
                selectionLocked || candidateUrls.length === 0
              }
              onClick={selectAll}
              className={cn(
                isAllActionActive &&
                  "bg-royal text-white border-royal hover:bg-royal"
              )}
              title={
                selectionLocked
                  ? "Selection locked"
                  : candidateUrls.length === 0
                    ? "No URLs"
                    : "Select all URLs"
              }
            >
              all ({allUrls.length})
            </Button>
          </div>
        </div>
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white border-b">
            <tr className="text-left text-neutral-300">
              <th className="px-4 py-3 w-10">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  disabled={selectionLocked}
                  onChange={toggleAllVisible}
                />
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => handleSortClick("canonicalUrl")}
                  className="inline-flex items-center gap-1 hover:text-neutral-100"
                >
                  Candidate URL
                  <span className="text-xs">
                    {sortIndicator("canonicalUrl")}
                  </span>
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => handleSortClick("matchType")}
                  className="inline-flex items-center gap-1 hover:text-neutral-100"
                >
                  Score
                  <span className="text-xs">{sortIndicator("matchType")}</span>
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => handleSortClick("users")}
                  className="inline-flex items-center gap-1 hover:text-neutral-100"
                >
                  Users
                  <span className="text-xs">{sortIndicator("users")}</span>
                </button>
              </th>
              <th className="px-4 py-3">Users&nbsp;%</th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => handleSortClick("events")}
                  className="inline-flex items-center gap-1 hover:text-neutral-100"
                >
                  Events
                  <span className="text-xs">{sortIndicator("events")}</span>
                </button>
              </th>
              <th className="px-4 py-3">Events&nbsp;%</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.map((row) => {
              const selected = selectedSet.has(row.canonicalUrl);
              const matchType = toMatchType(row.score);
              return (
                <tr key={row.canonicalUrl} className="border-b last:border-b-0">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selected}
                      disabled={selectionLocked}
                      onChange={() => toggleOne(row.canonicalUrl)}
                    />
                  </td>
                  <td
                    className="px-4 py-3 max-w-[420px] truncate text-neutral-200"
                    title={row.canonicalUrl}
                  >
                    {row.canonicalUrl}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex rounded px-2 py-1 text-xs font-semibold text-center",
                        matchType === "EXACT_MATCH" &&
                          "bg-mint/20 text-gray-600 border border-mint/30",
                        matchType === "HIGH_SIMILARITY" &&
                          "bg-blue-100/20 text-gray-600 border border-blue-100/30",
                        matchType === "MEDIUM_SIMILARITY" &&
                          "bg-yellow-100/20 text-gray-600 border border-yellow-700/30",
                        matchType === "LOW_SIMILARITY" &&
                          "bg-red-200/20 text-gray-600 border border-red-400/30"
                      )}
                    >
                      {SCORE_TO_LABEL[matchType]}
                    </span>
                  </td>
                  <td className="px-4 py-3">{row.users.toLocaleString()}</td>
                  <td className="px-4 py-3">{fmtPct(row.usersPct)}</td>
                  <td className="px-4 py-3">{row.events.toLocaleString()}</td>
                  <td className="px-4 py-3">{fmtPct(row.eventsPct)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t p-4">
        <div className="text-sm text-neutral-300">
          {selectedUrls.length} URLs selected
          <span className="mx-2">•</span>
          {selectedEvents.toLocaleString()} events
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            disabled={selectedUrls.length === 0}
            onClick={() => exportSelectedCsv(candidateUrls, selectedUrls)}
          >
            Export Selected
          </Button>
          <Button
            variant="default"
            disabled={
              selectionLocked || selectedUrls.length === 0
            }
            onClick={() => setDeliveryOpen(true)}
          >
            Deliver
          </Button>
        </div>
      </div>

      <ContextualSimilarityDeliveryModal
        modelId={modelId}
        open={deliveryOpen}
        onOpenChange={setDeliveryOpen}
        form={detailForm}
        setForm={setDetailForm}
      />
    </div>
  );
}
