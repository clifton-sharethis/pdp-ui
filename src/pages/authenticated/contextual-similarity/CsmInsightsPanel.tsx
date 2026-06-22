import { useIsFetching, useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef } from "react";

import {
  CATEGORY_CHART_IDS,
  MOCKED_GRAPHS,
} from "@/features/insights/chart-configs";
import {
  InsightsPanelGrid,
  type InsightsBarItem,
  type InsightsDemoItem,
  type InsightsGeoItem,
} from "@/features/insights/InsightsPanelGrid";
import type { InsightsFieldResponse } from "@/features/insights/components/InsightsFieldBody";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { useHiddenInsightChartIds } from "@/hooks/useHiddenInsightChartIds";
import { API } from "@/lib/services/api";
import type {
  DemographicChartType,
  DemographicsInsightsData,
} from "@/models/DemographicsInsightsData";
import { useInsightsStore } from "@/stores/use-insights-store";
import { useUserStore } from "@/stores/use-user-store";

import {
  csmBarFieldToChartId,
  csmGeoFieldToChartId,
  getCsmInsightsChartIds,
} from "./csmInsightChartIds";
import {
  CSM_INSIGHTS_BAR_FIELDS,
  CSM_INSIGHTS_GEO_FIELDS,
  csmBarFieldIndex,
  csmGeoFieldIndex,
  useContextualSimilarityInsights,
} from "./useContextualSimilarityInsights";

const DEMO_SNAPSHOT: InsightsDemoItem[] = [
  { chartId: "20-dashboard", field: "ages" as DemographicChartType },
  { chartId: "23-dashboard", field: "genders" as DemographicChartType },
];

function csmFieldResponse(raw: unknown): InsightsFieldResponse {
  return { data: raw, selectedData: [] };
}

export function CsmInsightsPanel({
  modelId,
  modelDisplayName,
  candidateCanonicalUrls,
  selectedUrls,
  enabled,
}: {
  modelId: string | undefined;
  modelDisplayName: string;
  candidateCanonicalUrls: string[];
  selectedUrls: string[];
  enabled: boolean;
}) {
  const { data: orgData } = useCurrentOrganization();
  const audienceInsights = orgData?.organization?.audienceInsights;
  const user = useUserStore();
  const orgId = user.currentOrganization?._id;
  const hiddenChartIds = useHiddenInsightChartIds();

  const disabledChartIds = useMemo(() => {
    // Seed with charts hidden by the data-quality feature flag so every render
    // block and the visibility popover (all keyed on disabledChartIds) skip them.
    const disabled = new Set<string>(hiddenChartIds);
    if (audienceInsights) {
      const flagMap: Record<string, boolean | undefined> = {
        onlineBehavior: audienceInsights.onlineBehavior,
        demographics: audienceInsights.demographics,
        geographics: audienceInsights.geographics,
      };
      for (const [key, enabled] of Object.entries(flagMap)) {
        if (enabled === false && CATEGORY_CHART_IDS[key]) {
          for (const id of CATEGORY_CHART_IDS[key]) {
            disabled.add(id);
          }
        }
      }
    }
    return disabled;
  }, [audienceInsights, hiddenChartIds]);

  const csmChartIds = useMemo(
    () => getCsmInsightsChartIds().filter((id) => !disabledChartIds.has(id)),
    [disabledChartIds]
  );

  const csmVisibleCharts = useInsightsStore((s) => s.csmVisibleCharts);
  const applyBulkChanges = useInsightsStore((s) => s.applyBulkChanges);
  const hideChart = useInsightsStore((s) => s.hideChart);

  const { data: model } = useQuery({
    queryKey: ["contextualSimilarityModel", modelId],
    queryFn: () => API.getContextualSimilarityModel(modelId!),
    enabled: !!modelId,
  });

  useEffect(() => {
    if (!modelId || !model || !orgId) return;
    useInsightsStore.getState().initFromModel(modelId, model, orgId, csmChartIds);
    return () => {
      useInsightsStore.getState().clearModelScope();
    };
  }, [modelId, model, orgId, csmChartIds]);

  const isStoreReady = useInsightsStore(
    (s) => s.csmModelId === modelId && s.csmOrgId === orgId
  );

  const { demographics, getBar, getGeo } = useContextualSimilarityInsights({
    modelId,
    candidateCanonicalUrls,
    selectedUrls,
    enabled,
    visibleCharts: csmVisibleCharts,
  });

  const isDataFetching = useIsFetching({
    predicate: (q) => q.queryKey[0] === "contextual-similarity-insights",
  });

  const demoBlob = demographics.data as DemographicsInsightsData | undefined;

  // Stable WeakMap-based wrapper so geo data objects keep the same reference
  const csmDataCache = useRef(new WeakMap<object, InsightsFieldResponse>());
  const wrapData = useCallback((raw: unknown): InsightsFieldResponse => {
    if (raw && typeof raw === "object") {
      const key = raw as object;
      const cached = csmDataCache.current.get(key);
      if (cached) return cached;
      const wrapped = csmFieldResponse(raw);
      csmDataCache.current.set(key, wrapped);
      return wrapped;
    }
    return csmFieldResponse(raw);
  }, []);

  const barItems: InsightsBarItem[] = CSM_INSIGHTS_BAR_FIELDS.flatMap(
    (field) => {
      const id = csmBarFieldToChartId(field);
      if (!id) return [];
      const graph = MOCKED_GRAPHS.find(
        (x) => x.field === field && x.type === "bar"
      );
      if (!graph) return [];
      const q = getBar(csmBarFieldIndex(field));
      return [
        {
          id,
          field,
          graph,
          isPending: q.isPending,
          isError: q.isError,
          data: q.data !== undefined ? (q.data as InsightsFieldResponse) : undefined,
          categoryGraphReadOnly: field === "categories",
        },
      ];
    }
  );

  const geoItems: InsightsGeoItem[] = CSM_INSIGHTS_GEO_FIELDS.flatMap(
    (field) => {
      const id = csmGeoFieldToChartId(field);
      if (!id) return [];
      const graph = MOCKED_GRAPHS.find(
        (x) => x.field === field && x.type === "geo_map"
      );
      if (!graph) return [];
      const q = getGeo(csmGeoFieldIndex(field));
      return [
        {
          id,
          field,
          graph,
          isPending: q.isPending,
          isError: q.isError,
          data: q.data !== undefined ? wrapData(q.data) : undefined,
        },
      ];
    }
  );

  return (
    <InsightsPanelGrid
      modelDisplayName={modelDisplayName}
      getDetailHref={(chartId) =>
        `/contextual-similarity/${modelId}/insights/${chartId}`
      }
      isFetching={isDataFetching > 0}
      chartIds={csmChartIds}
      audienceInsights={audienceInsights}
      disabledChartIds={disabledChartIds}
      visibleCharts={csmVisibleCharts}
      isReady={isStoreReady}
      onHideChart={hideChart}
      onApplyBulkChanges={applyBulkChanges}
      demoBlob={demoBlob}
      demoIsPending={demographics.isPending}
      demoIsError={demographics.isError}
      demoItems={DEMO_SNAPSHOT}
      barItems={barItems}
      geoItems={geoItems}
    />
  );
}
