import { useIsFetching } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { useMemo, useRef } from "react";

import Button from "@/components/Button";
import {
  InsightsFieldBody,
  type InsightsFieldResponse,
} from "@/features/insights/components/InsightsFieldBody";
import { InsightsChartVisibilityPopover } from "@/features/insights/components/InsightsChartVisibilityPopover";
import { useExportInsightsPptx } from "@/features/insights/hooks/useExportInsightsPptx";
import { MOCKED_GRAPHS } from "@/features/insights/chart-configs";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import type {
  DemographicChartType,
  DemographicsInsightsData,
} from "@/models/DemographicsInsightsData";
import { toast } from "sonner";

import {
  csmBarFieldToChartId,
  csmGeoFieldToChartId,
  getCsmInsightsChartIds,
} from "./csmInsightChartIds";
import SingleDemographicTile from "../conversation/custom-insights/SingleDemographicTile";
import {
  CSM_INSIGHTS_BAR_FIELDS,
  CSM_INSIGHTS_GEO_FIELDS,
  csmBarFieldIndex,
  csmGeoFieldIndex,
  useContextualSimilarityInsights,
} from "./useContextualSimilarityInsights";
import { useCsmInsightsVisibility } from "./useCsmInsightsVisibility";

/** Raw CSM insights payloads are the graph body; conversation queries wrap as `{ data, selectedData }`. */
function csmFieldResponse(raw: unknown): InsightsFieldResponse {
  return { data: raw, selectedData: [] };
}

const DEMO_SNAPSHOT: { chartId: string; field: DemographicChartType }[] = [
  { chartId: "20-dashboard", field: "ages" },
  { chartId: "23-dashboard", field: "genders" },
];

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

  const csmChartIds = useMemo(() => getCsmInsightsChartIds(), []);
  const { isChartHidden, applyBulkChanges, hideChart } = useCsmInsightsVisibility(
    modelId,
    csmChartIds
  );

  const { demographics, isPending, getBar, getGeo } =
    useContextualSimilarityInsights({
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

  if (isPending) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-royal" />
      </div>
    );
  }

  const demoBlob = demographics.data as DemographicsInsightsData;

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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DEMO_SNAPSHOT.map(({ chartId, field }) => {
          if (isChartHidden(chartId)) return null;
          const g = MOCKED_GRAPHS.find((x) => x.id === chartId);
          if (!g) return null;
          return (
            <SingleDemographicTile
              key={chartId}
              externalDemographicsData={demoBlob}
              audienceLabel={modelDisplayName}
              demographicType={field}
              title={g.title}
              description={g.description}
              chartId={`csm-${modelId}-${chartId}`}
              useConversationStoreForVisibility={false}
              onRemoveFromLayout={() => hideChart(chartId)}
            />
          );
        })}
        {CSM_INSIGHTS_BAR_FIELDS.map((field) => {
          const id = csmBarFieldToChartId(field);
          if (id == null || isChartHidden(id)) return null;
          const g = MOCKED_GRAPHS.find(
            (x) => x.field === field && x.type === "bar"
          );
          const q = getBar(csmBarFieldIndex(field));
          if (!g || q.data === undefined) return null;
          return (
            <InsightsFieldBody
              key={field}
              field={g.field}
              metric={g.metric}
              type={g.type}
              title={g.title}
              description={g.description}
              data={q.data as InsightsFieldResponse}
              chartId={`csm-${modelId}-bar-${field}`}
              useConversationStoreForVisibility={false}
              categoryGraphReadOnly={field === "categories"}
              onRemoveFromLayout={() => hideChart(id)}
            />
          );
        })}
        {CSM_INSIGHTS_GEO_FIELDS.map((field) => {
          const id = csmGeoFieldToChartId(field);
          if (id == null || isChartHidden(id)) return null;
          const g = MOCKED_GRAPHS.find(
            (x) => x.field === field && x.type === "geo_map"
          );
          const q = getGeo(csmGeoFieldIndex(field));
          if (!g || q.data === undefined) return null;
          return (
            <InsightsFieldBody
              key={field}
              field={g.field}
              metric={g.metric}
              type={g.type}
              title={g.title}
              description={g.description}
              data={csmFieldResponse(q.data)}
              chartId={`csm-${modelId}-geo-${field}`}
              useConversationStoreForVisibility={false}
              onRemoveFromLayout={() => hideChart(id)}
            />
          );
        })}
      </div>
    </div>
  );
}
