import { MOCKED_GRAPHS } from "@/features/insights/chart-configs";

import {
  CSM_INSIGHTS_BAR_FIELDS,
  CSM_INSIGHTS_GEO_FIELDS,
} from "./useContextualSimilarityInsights";

const DEMO_CHART_IDS = ["20-dashboard", "23-dashboard"] as const;

export function getCsmInsightsChartIds(): string[] {
  const ids: string[] = [...DEMO_CHART_IDS];
  for (const field of CSM_INSIGHTS_BAR_FIELDS) {
    const g = MOCKED_GRAPHS.find(
      (x) => x.field === field && x.type === "bar"
    );
    if (g) ids.push(g.id);
  }
  for (const field of CSM_INSIGHTS_GEO_FIELDS) {
    const g = MOCKED_GRAPHS.find(
      (x) => x.field === field && x.type === "geo_map"
    );
    if (g) ids.push(g.id);
  }
  return ids;
}

export function csmBarFieldToChartId(
  field: (typeof CSM_INSIGHTS_BAR_FIELDS)[number]
): string | undefined {
  return MOCKED_GRAPHS.find((x) => x.field === field && x.type === "bar")
    ?.id;
}

export function csmGeoFieldToChartId(
  field: (typeof CSM_INSIGHTS_GEO_FIELDS)[number]
): string | undefined {
  return MOCKED_GRAPHS.find(
    (x) => x.field === field && x.type === "geo_map"
  )?.id;
}
