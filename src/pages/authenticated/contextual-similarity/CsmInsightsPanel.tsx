import { useIsFetching, useQuery } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import Button from "@/components/Button";
import {
  CATEGORY_CHART_IDS,
  MOCKED_GRAPHS,
} from "@/features/insights/chart-configs";
import { InsightsChartVisibilityPopover } from "@/features/insights/components/InsightsChartVisibilityPopover";
import {
  InsightsFieldBody,
  type InsightsFieldResponse,
} from "@/features/insights/components/InsightsFieldBody";
import { useExportInsightsPptx } from "@/features/insights/hooks/useExportInsightsPptx";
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
import SingleDemographicTile from "../conversation/custom-insights/SingleDemographicTile";

/** Raw CSM insights payloads are the graph body; conversation queries wrap as `{ data, selectedData }`. */
function csmFieldResponse(raw: unknown): InsightsFieldResponse {
  return { data: raw, selectedData: [] };
}

function tileSkeleton(key: string) {
  return (
    <div
      key={key}
      className="p-4 text-p border border-neutral-400 rounded-md w-full text-center grid place-items-center min-h-[640px]"
    >
      <Loader2 className="animate-spin text-royal" />
    </div>
  );
}

function tileError(key: string) {
  return (
    <div
      key={key}
      className="p-4 text-p bg-red-50 border border-red-600 rounded-md w-full text-center grid place-items-center"
    >
      There was an error trying to get your data, please try again or contact
      support.
    </div>
  );
}

const DEMO_SNAPSHOT: { chartId: string; field: DemographicChartType }[] = [
  { chartId: "20-dashboard", field: "ages" },
  { chartId: "23-dashboard", field: "genders" },
];

function CsmChartGridItem({
  detailHref,
  children,
}: {
  detailHref: string;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const handleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.closest("button") ||
      target.closest('[data-graph-component="actions"]')
    ) {
      return;
    }
    navigate(detailHref);
  };
  return (
    <div
      onClick={handleClick}
      className="cursor-pointer rounded-2xl transition-shadow hover:shadow-lg"
    >
      {children}
    </div>
  );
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
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: orgData } = useCurrentOrganization();
  const audienceInsights = orgData?.organization?.audienceInsights;
  const exportPptx = useExportInsightsPptx();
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
  // Subscribe directly to csmVisibleCharts so this panel re-renders when
  // visibility toggles. The store's bare `isChartHidden` selector returns a
  // stable function ref and would not trigger updates here.
  const csmVisibleCharts = useInsightsStore((s) => s.csmVisibleCharts);
  const isChartHidden = useCallback(
    (id: string) => !csmVisibleCharts.has(id),
    [csmVisibleCharts]
  );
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
  });

  const isDataFetching = useIsFetching({
    predicate: (q) => q.queryKey[0] === "contextual-similarity-insights",
  });

  const handleExportPptx = () => {
    if (!containerRef.current) {
      toast.error(
        "There was a problem exporting your insights, please contact support."
      );
      return;
    }
    exportPptx(containerRef.current, modelDisplayName);
  };

  const demoBlob = demographics.data as DemographicsInsightsData | undefined;

  const csmDataCache = useRef(new WeakMap<object, InsightsFieldResponse>());
  const wrapResponse = useCallback((raw: unknown): InsightsFieldResponse => {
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

  const hideChartRef = useRef(hideChart);
  hideChartRef.current = hideChart;
  const removeHandlerCache = useRef(new Map<string, () => void>());
  const getRemoveHandler = useCallback((id: string) => {
    let h = removeHandlerCache.current.get(id);
    if (!h) {
      h = () => hideChartRef.current(id);
      removeHandlerCache.current.set(id, h);
    }
    return h;
  }, []);

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto custom-scrollbar p-0"
      ref={containerRef}
    >
      <div className="flex shrink-0 items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <InsightsChartVisibilityPopover
            chartIds={csmChartIds}
            audienceInsights={audienceInsights}
            isChartHidden={isChartHidden}
            onApply={applyBulkChanges}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            preset="gray"
            onClick={handleExportPptx}
            className="gap-2 border border-gray-300 bg-white max-sm:h-12 max-sm:w-12 max-sm:p-0"
            disabled={isDataFetching > 0}
            data-testid="download-pptx-csm"
          >
            {isDataFetching > 0 ? (
              <Loader2 size={24} className="animate-spin" />
            ) : (
              <Download size={24} />
            )}
            <span className="max-lg:hidden">Export to PPTX</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 auto-rows-[640px]">
        {isStoreReady ? null : (
          <>
            {csmChartIds
              .filter((id) => !isChartHidden(id))
              .map((id) => tileSkeleton(id))}
          </>
        )}
        {isStoreReady && DEMO_SNAPSHOT.map(({ chartId, field }) => {
          if (disabledChartIds.has(chartId)) return null;
          if (isChartHidden(chartId)) return null;
          const g = MOCKED_GRAPHS.find((x) => x.id === chartId);
          if (!g) return null;
          if (demographics.isPending) return tileSkeleton(chartId);
          if (demographics.isError || !demoBlob) return tileError(chartId);
          return (
            <CsmChartGridItem
              key={chartId}
              detailHref={`/contextual-similarity/${modelId}/insights/${chartId}`}
            >
              <SingleDemographicTile
                externalDemographicsData={demoBlob}
                audienceLabel={modelDisplayName}
                demographicType={field}
                title={g.title}
                description={g.description}
                chartId={chartId}
                useConversationStoreForVisibility={false}
                onRemoveFromLayout={getRemoveHandler(chartId)}
              />
            </CsmChartGridItem>
          );
        })}
        {isStoreReady && CSM_INSIGHTS_BAR_FIELDS.map((field) => {
          const id = csmBarFieldToChartId(field);
          if (id == null || disabledChartIds.has(id) || isChartHidden(id))
            return null;
          const g = MOCKED_GRAPHS.find(
            (x) => x.field === field && x.type === "bar"
          );
          if (!g) return null;
          const q = getBar(csmBarFieldIndex(field));
          if (q.isPending) return tileSkeleton(field);
          if (q.isError) return tileError(field);
          if (q.data === undefined) return null;
          return (
            <CsmChartGridItem
              key={field}
              detailHref={`/contextual-similarity/${modelId}/insights/${g.id}`}
            >
              <InsightsFieldBody
                field={g.field}
                metric={g.metric}
                type={g.type}
                title={g.title}
                description={g.description}
                data={q.data as InsightsFieldResponse}
                chartId={g.id}
                useConversationStoreForVisibility={false}
                categoryGraphReadOnly={field === "categories"}
                onRemoveFromLayout={getRemoveHandler(id)}
              />
            </CsmChartGridItem>
          );
        })}
        {isStoreReady && CSM_INSIGHTS_GEO_FIELDS.map((field) => {
          const id = csmGeoFieldToChartId(field);
          if (id == null || disabledChartIds.has(id) || isChartHidden(id))
            return null;
          const g = MOCKED_GRAPHS.find(
            (x) => x.field === field && x.type === "geo_map"
          );
          if (!g) return null;
          const q = getGeo(csmGeoFieldIndex(field));
          if (q.isPending) return tileSkeleton(field);
          if (q.isError) return tileError(field);
          if (q.data === undefined) return null;
          return (
            <CsmChartGridItem
              key={field}
              detailHref={`/contextual-similarity/${modelId}/insights/${g.id}`}
            >
              <InsightsFieldBody
                field={g.field}
                metric={g.metric}
                type={g.type}
                title={g.title}
                description={g.description}
                data={wrapResponse(q.data)}
                chartId={g.id}
                useConversationStoreForVisibility={false}
                onRemoveFromLayout={getRemoveHandler(id)}
              />
            </CsmChartGridItem>
          );
        })}
      </div>
    </div>
  );
}
