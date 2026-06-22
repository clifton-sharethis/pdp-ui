import debouncePromise from "debounce-promise";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  CATEGORY_CHART_IDS,
  CHART_VALUE_MAP,
  MOCKED_GRAPHS,
  VALUE_TO_CHART_MAP,
} from "@/features/insights/chart-configs";
import {
  InsightsPanelGrid,
  type InsightsBarItem,
  type InsightsDemoItem,
  type InsightsGeoItem,
} from "@/features/insights/InsightsPanelGrid";
import type { InsightsFieldResponse } from "@/features/insights/components/InsightsFieldBody";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { API } from "@/lib/services/api";
import type {
  DemographicChartType,
  DemographicsInsightsData,
} from "@/models/DemographicsInsightsData";
import type { LookalikeInsightEntry, LookalikeModelV2 } from "@/models/LookalikeModelV2";
import { useUserStore } from "@/stores/use-user-store";

import { LookalikeModelChartDetailView } from "./LookalikeModelChartDetailView";
import {
  LAM_INSIGHTS_BAR_FIELDS,
  LAM_INSIGHTS_GEO_FIELDS,
  lamBarFieldIndex,
  lamGeoFieldIndex,
  useLookalikeModelInsights,
} from "./useLookalikeModelInsights";

const DEMO_SNAPSHOT: InsightsDemoItem[] = [
  { chartId: "20-dashboard", field: "ages" as DemographicChartType },
  { chartId: "23-dashboard", field: "genders" as DemographicChartType },
];

const DEMO_CHART_IDS = DEMO_SNAPSHOT.map((d) => d.chartId);

function getLamChartIds(): string[] {
  const ids: string[] = [...DEMO_CHART_IDS];
  for (const field of LAM_INSIGHTS_BAR_FIELDS) {
    const g = MOCKED_GRAPHS.find((x) => x.field === field && x.type === "bar");
    if (g) ids.push(g.id);
  }
  for (const field of LAM_INSIGHTS_GEO_FIELDS) {
    const g = MOCKED_GRAPHS.find((x) => x.field === field && x.type === "geo_map");
    if (g) ids.push(g.id);
  }
  return ids;
}

function buildInsightsPayload(
  visibleCharts: Set<string>
): LookalikeInsightEntry[] {
  return Array.from(visibleCharts)
    .map((id) => CHART_VALUE_MAP[id])
    .filter(Boolean)
    .map((value) => ({ value }));
}

const debouncedSave = debouncePromise(
  (id: string, insights: LookalikeInsightEntry[], orgId?: string) =>
    API.saveLookalikeModelInsights(id, insights, orgId),
  2000
);

function wrapRaw(raw: unknown): InsightsFieldResponse {
  return { data: raw, selectedData: [] };
}

export function LookalikeModelInsightsPanel({
  model,
}: {
  model: LookalikeModelV2;
}) {
  const modelId = model._id;
  const [maximizedChartId, setMaximizedChartId] = useState<string | null>(null);
  const { data: orgData } = useCurrentOrganization();
  const audienceInsights = orgData?.organization?.audienceInsights;
  const orgId = useUserStore((s) => s.currentOrganization?._id);

  const disabledChartIds = useMemo(() => {
    if (!audienceInsights) return new Set<string>();
    const disabled = new Set<string>();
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
    return disabled;
  }, [audienceInsights]);

  const allChartIds = useMemo(
    () => getLamChartIds().filter((id) => !disabledChartIds.has(id)),
    [disabledChartIds]
  );

  // Initialize visibility from saved insights on the model
  const [visibleCharts, setVisibleCharts] = useState<Set<string>>(() => {
    if (orgId) {
      const saved = model.insights?.[orgId];
      if (saved && saved.length > 0) {
        return new Set(
          saved
            .map((e) => VALUE_TO_CHART_MAP[e.value])
            .filter(Boolean)
        );
      }
    }
    return new Set(allChartIds);
  });

  // Re-initialize if orgId becomes available after first render
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current || !orgId) return;
    initialized.current = true;
    const saved = model.insights?.[orgId];
    if (saved && saved.length > 0) {
      setVisibleCharts(
        new Set(
          saved
            .map((e) => VALUE_TO_CHART_MAP[e.value])
            .filter(Boolean)
        )
      );
    } else {
      setVisibleCharts(new Set(allChartIds));
    }
  }, [orgId, model.insights, allChartIds]);

  const queryClient = useQueryClient();

  const persistVisibility = useCallback(
    (next: Set<string>) => {
      const insights = buildInsightsPayload(next);
      // Optimistically update the query cache so re-hydration after a tab
      // switch reads the latest insights instead of the stale server snapshot.
      if (orgId) {
        queryClient.setQueryData<LookalikeModelV2>(
          ["lookalike-model-v2", modelId],
          (old) =>
            old
              ? { ...old, insights: { ...(old.insights ?? {}), [orgId]: insights } }
              : old
        );
      }
      debouncedSave(modelId, insights, orgId);
    },
    [modelId, orgId, queryClient]
  );

  const hideChart = useCallback(
    (id: string) => {
      setVisibleCharts((prev) => {
        const next = new Set(prev);
        next.delete(id);
        persistVisibility(next);
        return next;
      });
    },
    [persistVisibility]
  );

  const applyBulkChanges = useCallback(
    (visibility: Record<string, boolean>) => {
      const next = new Set<string>();
      for (const [id, isVisible] of Object.entries(visibility)) {
        if (isVisible) next.add(id);
      }
      setVisibleCharts(next);
      persistVisibility(next);
    },
    [persistVisibility]
  );

  const { demographics, getBar, getGeo } = useLookalikeModelInsights({
    modelId,
    enabled: true,
    visibleCharts,
  });

  const isDataFetching = useIsFetching({
    predicate: (q) => q.queryKey[0] === "lookalike-model-insights",
  });

  const demoBlob = demographics.data as DemographicsInsightsData | undefined;

  // WeakMap cache so geo data objects keep stable references across renders
  const geoDataCache = useRef(new WeakMap<object, InsightsFieldResponse>());
  const wrapGeo = useCallback((raw: unknown): InsightsFieldResponse => {
    if (raw && typeof raw === "object") {
      const key = raw as object;
      const cached = geoDataCache.current.get(key);
      if (cached) return cached;
      const wrapped = wrapRaw(raw);
      geoDataCache.current.set(key, wrapped);
      return wrapped;
    }
    return wrapRaw(raw);
  }, []);

  const barItems: InsightsBarItem[] = LAM_INSIGHTS_BAR_FIELDS.flatMap(
    (field) => {
      const graph = MOCKED_GRAPHS.find(
        (x) => x.field === field && x.type === "bar"
      );
      if (!graph) return [];
      const q = getBar(lamBarFieldIndex(field));
      return [
        {
          id: graph.id,
          field,
          graph,
          isPending: q.isPending,
          isError: q.isError,
          data:
            q.data !== undefined
              ? (q.data as InsightsFieldResponse)
              : undefined,
          categoryGraphReadOnly: field === "categories",
        },
      ];
    }
  );

  const geoItems: InsightsGeoItem[] = LAM_INSIGHTS_GEO_FIELDS.flatMap(
    (field) => {
      const graph = MOCKED_GRAPHS.find(
        (x) => x.field === field && x.type === "geo_map"
      );
      if (!graph) return [];
      const q = getGeo(lamGeoFieldIndex(field));
      return [
        {
          id: graph.id,
          field,
          graph,
          isPending: q.isPending,
          isError: q.isError,
          data: q.data !== undefined ? wrapGeo(q.data) : undefined,
        },
      ];
    }
  );

  if (maximizedChartId) {
    return (
      <LookalikeModelChartDetailView
        model={model}
        chartId={maximizedChartId}
        onBack={() => setMaximizedChartId(null)}
      />
    );
  }

  return (
    <InsightsPanelGrid
      modelDisplayName={model.name}
      onChartClick={setMaximizedChartId}
      isFetching={isDataFetching > 0}
      chartIds={allChartIds}
      audienceInsights={audienceInsights}
      disabledChartIds={disabledChartIds}
      visibleCharts={visibleCharts}
      isReady={true}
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
