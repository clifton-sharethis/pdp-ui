import { useQueries, type QueryKey } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import { MOCKED_GRAPHS } from "@/features/insights/chart-configs";
import { API } from "@/lib/services/api";

const SLOT_STAGGER_MS = 150;
const INITIAL_OPEN_SLOTS = 2;

export const CSM_INSIGHTS_BAR_FIELDS = [
  "concepts",
  "categories",
  "channel",
  "domain",
  "asn_org",
  "city",
  "postal_code",
  "language",
  "device_type",
  "os",
] as const;

export const CSM_INSIGHTS_GEO_FIELDS = ["geo_iso", "geo_subiso"] as const;

// Resolve chart IDs from MOCKED_GRAPHS once at module level
const CSM_DEMO_CHART_IDS = ["20-dashboard", "23-dashboard"];

const CSM_BAR_CHART_IDS = CSM_INSIGHTS_BAR_FIELDS.map(
  (field) =>
    MOCKED_GRAPHS.find((x) => x.field === field && x.type === "bar")?.id ?? ""
);

const CSM_GEO_CHART_IDS = CSM_INSIGHTS_GEO_FIELDS.map(
  (field) =>
    MOCKED_GRAPHS.find((x) => x.field === field && x.type === "geo_map")?.id ??
    ""
);

function useCsmSelection(
  candidateCanonicalUrls: string[],
  selectedUrls: string[]
) {
  return useMemo(() => {
    const n = candidateCanonicalUrls.length;
    const selN = selectedUrls.length;
    const isBaseline = selN === 0 || selN === n;
    const urls = isBaseline ? [] : [...selectedUrls];
    const urlsKey = urls.length ? [...urls].sort().join("\n") : "__baseline__";
    return { isBaseline, urls, urlsKey };
  }, [candidateCanonicalUrls, selectedUrls]);
}

const SCALE = 0;
const DEMO = 1;
const BAR0 = 2;
const nBar = CSM_INSIGHTS_BAR_FIELDS.length;
const GEO0 = BAR0 + nBar;

export function useContextualSimilarityInsights({
  modelId,
  candidateCanonicalUrls,
  selectedUrls,
  enabled,
  visibleCharts,
}: {
  modelId: string | undefined;
  candidateCanonicalUrls: string[];
  selectedUrls: string[];
  enabled: boolean;
  visibleCharts: Set<string>;
}) {
  const { isBaseline, urls, urlsKey } = useCsmSelection(
    candidateCanonicalUrls,
    selectedUrls
  );

  const baseEnabled = Boolean(enabled && modelId);

  const totalSlots = 2 + CSM_INSIGHTS_BAR_FIELDS.length + CSM_INSIGHTS_GEO_FIELDS.length;
  const [slotsOpen, setSlotsOpen] = useState(0);

  useEffect(() => {
    if (!baseEnabled) {
      setSlotsOpen(0);
      return;
    }
    setSlotsOpen(Math.min(INITIAL_OPEN_SLOTS, totalSlots));
    if (INITIAL_OPEN_SLOTS >= totalSlots) return;
    const interval = window.setInterval(() => {
      setSlotsOpen((prev) => {
        const next = prev + 1;
        if (next >= totalSlots) {
          window.clearInterval(interval);
          return totalSlots;
        }
        return next;
      });
    }, SLOT_STAGGER_MS);
    return () => window.clearInterval(interval);
  }, [baseEnabled, totalSlots, urlsKey]);

  const queries = useQueries({
    queries: [
      {
        queryKey: [
          "contextual-similarity-insights",
          modelId,
          "scale",
          urlsKey,
        ] as QueryKey,
        enabled: baseEnabled && SCALE < slotsOpen,
        staleTime: Infinity,
        queryFn: async (): Promise<unknown> =>
          API.postContextualSimilarityInsightsScale(modelId!, { urls }),
      },
      {
        queryKey: [
          "contextual-similarity-insights",
          modelId,
          "demographics",
          urlsKey,
        ] as QueryKey,
        enabled:
          baseEnabled &&
          DEMO < slotsOpen &&
          CSM_DEMO_CHART_IDS.some((id) => visibleCharts.has(id)),
        staleTime: Infinity,
        queryFn: async (): Promise<unknown> =>
          API.postContextualSimilarityInsightsDemographics(modelId!, { urls }),
      },
      ...CSM_INSIGHTS_BAR_FIELDS.map((field, i) => ({
        queryKey: [
          "contextual-similarity-insights",
          modelId,
          "bar",
          field,
          isBaseline ? "baseline" : "enhanced",
          urlsKey,
        ] as QueryKey,
        enabled:
          baseEnabled &&
          BAR0 + i < slotsOpen &&
          visibleCharts.has(CSM_BAR_CHART_IDS[i]),
        staleTime: Infinity,
        queryFn: async (): Promise<unknown> =>
          isBaseline
            ? API.postContextualSimilarityInsightsDataSourceComparison(
                modelId!,
                { field }
              )
            : API.postContextualSimilarityInsightsEnhanced(modelId!, {
                field,
                urls,
              }),
      })),
      ...CSM_INSIGHTS_GEO_FIELDS.map((field, i) => ({
        queryKey: [
          "contextual-similarity-insights",
          modelId,
          "geo",
          field,
          urlsKey,
        ] as QueryKey,
        enabled:
          baseEnabled &&
          GEO0 + i < slotsOpen &&
          visibleCharts.has(CSM_GEO_CHART_IDS[i]),
        staleTime: Infinity,
        queryFn: async (): Promise<unknown> =>
          API.postContextualSimilarityInsightsRaw(modelId!, {
            field,
            urls,
          }),
      })),
    ],
  });

  const scale = queries[SCALE];
  const demographics = queries[DEMO];
  const isPending = queries.some((q) => q.isPending);
  const isError = queries.some((q) => q.isError);

  const getBar = (i: number) => queries[BAR0 + i];
  const getGeo = (i: number) => queries[GEO0 + i];

  return {
    queries,
    isBaseline,
    urls,
    urlsKey,
    scale,
    demographics,
    isPending,
    isError,
    getBar,
    getGeo,
  };
}

export function csmBarFieldIndex(field: (typeof CSM_INSIGHTS_BAR_FIELDS)[number]) {
  return CSM_INSIGHTS_BAR_FIELDS.indexOf(field);
}

export function csmGeoFieldIndex(field: (typeof CSM_INSIGHTS_GEO_FIELDS)[number]) {
  return CSM_INSIGHTS_GEO_FIELDS.indexOf(field);
}
