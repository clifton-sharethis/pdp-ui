import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router";

import ListViewPageLayout from "@/components/ListViewPageLayout";
import { MOCKED_GRAPHS } from "@/features/insights/chart-configs";
import {
  InsightsFieldBody,
  type InsightsFieldResponse,
} from "@/features/insights/components/InsightsFieldBody";
import { API } from "@/lib/services/api";
import type {
  DemographicChartType,
  DemographicsInsightsData,
} from "@/models/DemographicsInsightsData";
import { useInsightsStore } from "@/stores/use-insights-store";

import { CsmModelHeader } from "./CsmModelHeader";
import {
  CSM_INSIGHTS_BAR_FIELDS,
  CSM_INSIGHTS_GEO_FIELDS,
  csmBarFieldIndex,
  csmGeoFieldIndex,
  useContextualSimilarityInsights,
} from "./useContextualSimilarityInsights";
import SingleDemographicTile from "../conversation/custom-insights/SingleDemographicTile";

type BarField = (typeof CSM_INSIGHTS_BAR_FIELDS)[number];
type GeoField = (typeof CSM_INSIGHTS_GEO_FIELDS)[number];

function isBarField(field: string): field is BarField {
  return (CSM_INSIGHTS_BAR_FIELDS as readonly string[]).includes(field);
}

function isGeoField(field: string): field is GeoField {
  return (CSM_INSIGHTS_GEO_FIELDS as readonly string[]).includes(field);
}

function getDisplayModelName(name: string | undefined): string {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return "—";
  const parts = trimmed.split(">");
  const last = parts[parts.length - 1]?.trim();
  return last || trimmed;
}

function csmFieldResponse(raw: unknown): InsightsFieldResponse {
  return { data: raw, selectedData: [] };
}

function CenteredSpinner() {
  return (
    <div className="grid h-full w-full place-items-center py-16">
      <Loader2 className="animate-spin text-royal" size={32} />
    </div>
  );
}

function NotFound({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center p-8">
      <p className="text-p text-neutral-500">Chart not found</p>
      <button
        onClick={onBack}
        className="mt-4 text-royal hover:underline"
      >
        Go back to Insights
      </button>
    </div>
  );
}

export function CsmChartDetailView() {
  const { id: modelId, chartId } = useParams<{
    id: string;
    chartId: string;
  }>();
  const navigate = useNavigate();

  useEffect(() => {
    if (!modelId) return;
    useInsightsStore.getState().initFromModel(modelId);
    return () => {
      useInsightsStore.getState().clearModelScope();
    };
  }, [modelId]);

  const { data: model, isLoading } = useQuery({
    queryKey: ["contextualSimilarityModel", modelId],
    queryFn: () => API.getContextualSimilarityModel(modelId!),
    enabled: !!modelId,
  });

  const candidateCanonicalUrls = useMemo(
    () => model?.candidateUrls?.map((c) => c.canonicalUrl) ?? [],
    [model?.candidateUrls]
  );
  const selectedUrls = useMemo(
    () => model?.selectedUrls ?? [],
    [model?.selectedUrls]
  );

  const { demographics, getBar, getGeo } = useContextualSimilarityInsights({
    modelId,
    candidateCanonicalUrls,
    selectedUrls,
    enabled: !!modelId,
  });

  const chartConfig = useMemo(
    () => MOCKED_GRAPHS.find((g) => g.id === chartId),
    [chartId]
  );

  const handleBack = () => {
    navigate(`/contextual-similarity/${modelId}/insights`);
  };

  if (!modelId || !chartId) return null;

  const modelDisplayName = getDisplayModelName(model?.name);

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col">
      <ListViewPageLayout
        header={
          <CsmModelHeader
            displayName={modelDisplayName}
            status={model?.status}
          />
        }
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-auto custom-scrollbar">
          <div className="flex items-center justify-between bg-white p-4 pb-0">
            <button
              onClick={handleBack}
              className="group flex items-center gap-2 text-royal hover:text-royal-dark"
            >
              <ArrowLeft
                size={20}
                className="transition-transform group-hover:-translate-x-1"
              />
              <span>Back to Insights</span>
            </button>
          </div>

          <div className="flex-1 p-4">
            <div className="mx-auto max-w-7xl">
              {!chartConfig ? (
                <NotFound onBack={handleBack} />
              ) : isLoading || !model ? (
                <CenteredSpinner />
              ) : chartConfig.type === "demographics" ? (
                (() => {
                  if (demographics.isPending) return <CenteredSpinner />;
                  const demoBlob = demographics.data as
                    | DemographicsInsightsData
                    | undefined;
                  if (demographics.isError || !demoBlob) {
                    return (
                      <div className="grid w-full place-items-center rounded-md border border-red-600 bg-red-50 p-4 text-center text-p">
                        There was an error trying to get your data, please try
                        again or contact support.
                      </div>
                    );
                  }
                  return (
                    <SingleDemographicTile
                      externalDemographicsData={demoBlob}
                      audienceLabel={modelDisplayName}
                      demographicType={
                        chartConfig.field as DemographicChartType
                      }
                      title={chartConfig.title}
                      description={chartConfig.description}
                      chartId={`csm-${modelId}-${chartConfig.id}`}
                      detailView={true}
                      useConversationStoreForVisibility={false}
                    />
                  );
                })()
              ) : chartConfig.type === "bar" &&
                isBarField(chartConfig.field) ? (
                (() => {
                  const q = getBar(
                    csmBarFieldIndex(chartConfig.field as BarField)
                  );
                  if (q.isPending) return <CenteredSpinner />;
                  if (q.isError || q.data === undefined) {
                    return (
                      <div className="grid w-full place-items-center rounded-md border border-red-600 bg-red-50 p-4 text-center text-p">
                        There was an error trying to get your data, please try
                        again or contact support.
                      </div>
                    );
                  }
                  return (
                    <InsightsFieldBody
                      field={chartConfig.field}
                      metric={chartConfig.metric}
                      type={chartConfig.type}
                      title={chartConfig.title}
                      description={chartConfig.description}
                      data={q.data as InsightsFieldResponse}
                      chartId={`csm-${modelId}-bar-${chartConfig.field}`}
                      detailView={true}
                      useConversationStoreForVisibility={false}
                      categoryGraphReadOnly={chartConfig.field === "categories"}
                    />
                  );
                })()
              ) : chartConfig.type === "geo_map" &&
                isGeoField(chartConfig.field) ? (
                (() => {
                  const q = getGeo(
                    csmGeoFieldIndex(chartConfig.field as GeoField)
                  );
                  if (q.isPending) return <CenteredSpinner />;
                  if (q.isError || q.data === undefined) {
                    return (
                      <div className="grid w-full place-items-center rounded-md border border-red-600 bg-red-50 p-4 text-center text-p">
                        There was an error trying to get your data, please try
                        again or contact support.
                      </div>
                    );
                  }
                  return (
                    <InsightsFieldBody
                      field={chartConfig.field}
                      metric={chartConfig.metric}
                      type={chartConfig.type}
                      title={chartConfig.title}
                      description={chartConfig.description}
                      data={csmFieldResponse(q.data)}
                      chartId={`csm-${modelId}-geo-${chartConfig.field}`}
                      detailView={true}
                      useConversationStoreForVisibility={false}
                    />
                  );
                })()
              ) : (
                <NotFound onBack={handleBack} />
              )}
            </div>
          </div>
        </div>
      </ListViewPageLayout>
    </div>
  );
}
