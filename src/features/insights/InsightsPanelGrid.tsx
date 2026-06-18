import { Download, Loader2 } from "lucide-react";
import { useCallback, useRef } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import Button from "@/components/Button";
import { MOCKED_GRAPHS } from "@/features/insights/chart-configs";
import { InsightsChartVisibilityPopover } from "@/features/insights/components/InsightsChartVisibilityPopover";
import {
  InsightsFieldBody,
  type InsightsFieldResponse,
} from "@/features/insights/components/InsightsFieldBody";
import { useExportInsightsPptx } from "@/features/insights/hooks/useExportInsightsPptx";
import type { AudienceInsightsFlags } from "@/features/insights/insights-visibility-config";
import type {
  DemographicChartType,
  DemographicsInsightsData,
} from "@/models/DemographicsInsightsData";
import type { GraphMetric, GraphType } from "@/models/HistoryItem/Graph";
import SingleDemographicTile from "@/pages/authenticated/conversation/custom-insights/SingleDemographicTile";

export type InsightsDemoItem = {
  chartId: string;
  field: DemographicChartType;
};

export type InsightsBarItem = {
  id: string;
  field: string;
  graph: { field: string; metric: GraphMetric; type: GraphType; id: string; title: string; description: string };
  isPending: boolean;
  isError: boolean;
  data: InsightsFieldResponse | undefined;
  categoryGraphReadOnly?: boolean;
};

export type InsightsGeoItem = {
  id: string;
  field: string;
  graph: { field: string; metric: GraphMetric; type: GraphType; id: string; title: string; description: string };
  isPending: boolean;
  isError: boolean;
  data: InsightsFieldResponse | undefined;
};

export type InsightsPanelGridProps = {
  modelDisplayName: string;
  /** Optional — if provided, tiles navigate to this href on click. */
  getDetailHref?: (chartId: string) => string;
  /** Optional — if provided (and no detail href), tiles call this on click. */
  onChartClick?: (chartId: string) => void;
  isFetching: boolean;
  chartIds: string[];
  audienceInsights?: AudienceInsightsFlags;
  disabledChartIds: Set<string>;
  visibleCharts: Set<string>;
  isReady: boolean;
  onHideChart: (id: string) => void;
  onApplyBulkChanges: (visibility: Record<string, boolean>) => void;
  demoBlob: DemographicsInsightsData | undefined;
  demoIsPending: boolean;
  demoIsError: boolean;
  demoItems: InsightsDemoItem[];
  barItems: InsightsBarItem[];
  geoItems: InsightsGeoItem[];
};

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

function InsightsChartGridItem({
  detailHref,
  onSelect,
  children,
}: {
  detailHref?: string;
  onSelect?: () => void;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  if (!detailHref && !onSelect) return <>{children}</>;
  const handleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.closest("button") ||
      target.closest('[data-graph-component="actions"]')
    ) {
      return;
    }
    if (detailHref) {
      navigate(detailHref);
    } else {
      onSelect?.();
    }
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

export function InsightsPanelGrid({
  modelDisplayName,
  getDetailHref,
  onChartClick,
  isFetching,
  chartIds,
  audienceInsights,
  disabledChartIds,
  visibleCharts,
  isReady,
  onHideChart,
  onApplyBulkChanges,
  demoBlob,
  demoIsPending,
  demoIsError,
  demoItems,
  barItems,
  geoItems,
}: InsightsPanelGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const exportPptx = useExportInsightsPptx();

  const isChartHidden = useCallback(
    (id: string) => !visibleCharts.has(id),
    [visibleCharts]
  );

  const hideChartRef = useRef(onHideChart);
  hideChartRef.current = onHideChart;
  const removeHandlerCache = useRef(new Map<string, () => void>());
  const getRemoveHandler = useCallback((id: string) => {
    let h = removeHandlerCache.current.get(id);
    if (!h) {
      h = () => hideChartRef.current(id);
      removeHandlerCache.current.set(id, h);
    }
    return h;
  }, []);

  const handleExportPptx = () => {
    if (!containerRef.current) {
      toast.error(
        "There was a problem exporting your insights, please contact support."
      );
      return;
    }
    exportPptx(containerRef.current, modelDisplayName);
  };

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto custom-scrollbar p-0"
      ref={containerRef}
    >
      <div className="flex shrink-0 items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <InsightsChartVisibilityPopover
            chartIds={chartIds}
            audienceInsights={audienceInsights}
            isChartHidden={isChartHidden}
            onApply={onApplyBulkChanges}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            preset="gray"
            onClick={handleExportPptx}
            className="gap-2 border border-gray-300 bg-white max-sm:h-12 max-sm:w-12 max-sm:p-0"
            disabled={isFetching}
            data-testid="download-pptx-insights"
          >
            {isFetching ? (
              <Loader2 size={24} className="animate-spin" />
            ) : (
              <Download size={24} />
            )}
            <span className="max-lg:hidden">Export to PPTX</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 auto-rows-[640px]">
        {!isReady && (
          <>
            {chartIds
              .filter((id) => !isChartHidden(id))
              .map((id) => tileSkeleton(id))}
          </>
        )}

        {isReady &&
          demoItems.map(({ chartId, field }) => {
            if (disabledChartIds.has(chartId) || isChartHidden(chartId))
              return null;
            const g = MOCKED_GRAPHS.find((x) => x.id === chartId);
            if (!g) return null;
            if (demoIsPending) return tileSkeleton(chartId);
            if (demoIsError || !demoBlob) return tileError(chartId);
            return (
              <InsightsChartGridItem
                key={chartId}
                detailHref={getDetailHref?.(chartId)}
                onSelect={onChartClick ? () => onChartClick(chartId) : undefined}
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
              </InsightsChartGridItem>
            );
          })}

        {isReady &&
          barItems.map((item) => {
            if (disabledChartIds.has(item.id) || isChartHidden(item.id))
              return null;
            if (item.isPending) return tileSkeleton(item.field);
            if (item.isError) return tileError(item.field);
            if (item.data === undefined) return null;
            return (
              <InsightsChartGridItem
                key={item.field}
                detailHref={getDetailHref?.(item.graph.id)}
                onSelect={
                  onChartClick ? () => onChartClick(item.graph.id) : undefined
                }
              >
                <InsightsFieldBody
                  field={item.graph.field}
                  metric={item.graph.metric}
                  type={item.graph.type}
                  title={item.graph.title}
                  description={item.graph.description}
                  data={item.data}
                  chartId={item.graph.id}
                  useConversationStoreForVisibility={false}
                  categoryGraphReadOnly={item.categoryGraphReadOnly}
                  onRemoveFromLayout={getRemoveHandler(item.id)}
                />
              </InsightsChartGridItem>
            );
          })}

        {isReady &&
          geoItems.map((item) => {
            if (disabledChartIds.has(item.id) || isChartHidden(item.id))
              return null;
            if (item.isPending) return tileSkeleton(item.field);
            if (item.isError) return tileError(item.field);
            if (item.data === undefined) return null;
            return (
              <InsightsChartGridItem
                key={item.field}
                detailHref={getDetailHref?.(item.graph.id)}
                onSelect={
                  onChartClick ? () => onChartClick(item.graph.id) : undefined
                }
              >
                <InsightsFieldBody
                  field={item.graph.field}
                  metric={item.graph.metric}
                  type={item.graph.type}
                  title={item.graph.title}
                  description={item.graph.description}
                  data={item.data}
                  chartId={item.graph.id}
                  useConversationStoreForVisibility={false}
                  onRemoveFromLayout={getRemoveHandler(item.id)}
                />
              </InsightsChartGridItem>
            );
          })}
      </div>
    </div>
  );
}
