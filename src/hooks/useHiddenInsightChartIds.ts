import { useMemo } from "react";

import {
  HIDE_PENDING_DATA_INSIGHTS_FLAG,
  PENDING_DATA_CHART_IDS,
} from "@/features/insights/chart-configs";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";

const EMPTY_CHART_IDS = new Set<string>();

/**
 * Chart IDs that must be hidden across every Insights surface (Audience Builder
 * and Contextual Similarity, grids and detail views) because their underlying
 * data is pending a fix. Driven by the org-level `hide_pending_data_insights`
 * feature flag. Returns an empty set when the flag is off. See DATASPHERE-4772.
 */
export function useHiddenInsightChartIds(): Set<string> {
  const featureFlags = useOrganizationFeatureFlags();
  const hide = featureFlags[HIDE_PENDING_DATA_INSIGHTS_FLAG] === true;
  return useMemo(
    () => (hide ? PENDING_DATA_CHART_IDS : EMPTY_CHART_IDS),
    [hide]
  );
}

export default useHiddenInsightChartIds;
