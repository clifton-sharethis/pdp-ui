import { useQueries, type QueryKey } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { MOCKED_GRAPHS } from "@/features/insights/chart-configs";
import { API } from "@/lib/services/api";

const SLOT_STAGGER_MS = 150;
const INITIAL_OPEN_SLOTS = 2;

export const LAM_INSIGHTS_BAR_FIELDS = [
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

export const LAM_INSIGHTS_GEO_FIELDS = ["geo_iso", "geo_subiso"] as const;

// Resolve chart IDs from MOCKED_GRAPHS once at module level
const LAM_DEMO_CHART_IDS = ["20-dashboard", "23-dashboard"];

const LAM_BAR_CHART_IDS = LAM_INSIGHTS_BAR_FIELDS.map(
  (field) =>
    MOCKED_GRAPHS.find((x) => x.field === field && x.type === "bar")?.id ?? ""
);

const LAM_GEO_CHART_IDS = LAM_INSIGHTS_GEO_FIELDS.map(
  (field) =>
    MOCKED_GRAPHS.find((x) => x.field === field && x.type === "geo_map")?.id ?? ""
);

const DEMO = 0;
const BAR0 = 1;
const nBar = LAM_INSIGHTS_BAR_FIELDS.length;
const GEO0 = BAR0 + nBar;

export function useLookalikeModelInsights({
  modelId,
  enabled,
  visibleCharts,
}: {
  modelId: string | undefined;
  enabled: boolean;
  visibleCharts: Set<string>;
}) {
  const baseEnabled = Boolean(enabled && modelId);
  const totalSlots = 1 + LAM_INSIGHTS_BAR_FIELDS.length + LAM_INSIGHTS_GEO_FIELDS.length;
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
  }, [baseEnabled, totalSlots]);

  const queries = useQueries({
    queries: [
      {
        queryKey: [
          "lookalike-model-insights",
          modelId,
          "demographics",
        ] as QueryKey,
        // Fire if any demo chart is visible
        enabled:
          baseEnabled &&
          DEMO < slotsOpen &&
          LAM_DEMO_CHART_IDS.some((id) => visibleCharts.has(id)),
        staleTime: Infinity,
        queryFn: async (): Promise<unknown> =>
          API.postLookalikeModelInsightsDemographics(modelId!),
      },
      ...LAM_INSIGHTS_BAR_FIELDS.map((field, i) => ({
        queryKey: [
          "lookalike-model-insights",
          modelId,
          "bar",
          field,
        ] as QueryKey,
        enabled:
          baseEnabled &&
          BAR0 + i < slotsOpen &&
          visibleCharts.has(LAM_BAR_CHART_IDS[i]),
        staleTime: Infinity,
        queryFn: async (): Promise<unknown> =>
          API.postLookalikeModelInsightsDataSourceComparison(modelId!, {
            field,
          }),
      })),
      ...LAM_INSIGHTS_GEO_FIELDS.map((field, i) => ({
        queryKey: [
          "lookalike-model-insights",
          modelId,
          "geo",
          field,
        ] as QueryKey,
        enabled:
          baseEnabled &&
          GEO0 + i < slotsOpen &&
          visibleCharts.has(LAM_GEO_CHART_IDS[i]),
        staleTime: Infinity,
        queryFn: async (): Promise<unknown> =>
          API.postLookalikeModelInsightsRaw(modelId!, { field }),
      })),
    ],
  });

  const demographics = queries[DEMO];
  const getBar = (i: number) => queries[BAR0 + i];
  const getGeo = (i: number) => queries[GEO0 + i];

  return { demographics, getBar, getGeo };
}

export function lamBarFieldIndex(
  field: (typeof LAM_INSIGHTS_BAR_FIELDS)[number]
) {
  return LAM_INSIGHTS_BAR_FIELDS.indexOf(field);
}

export function lamGeoFieldIndex(
  field: (typeof LAM_INSIGHTS_GEO_FIELDS)[number]
) {
  return LAM_INSIGHTS_GEO_FIELDS.indexOf(field);
}
