import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import Button from "@/components/Button";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { MOCKED_GRAPHS } from "@/features/insights/chart-configs";
import {
  InsightsFieldBody,
  type InsightsFieldResponse,
} from "@/features/insights/components/InsightsFieldBody";
import { useHiddenInsightChartIds } from "@/hooks/useHiddenInsightChartIds";
import { API } from "@/lib/services/api";
import type {
  DemographicChartType,
  DemographicsInsightsData,
} from "@/models/DemographicsInsightsData";
import { useInsightsStore } from "@/stores/use-insights-store";
import { useUserStore } from "@/stores/use-user-store";

import { getCsmInsightsChartIds } from "./csmInsightChartIds";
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
  const user = useUserStore();
  const orgId = user.currentOrganization?._id;
  const confirm = useConfirmDialog();
  const initFromModel = useInsightsStore((s) => s.initFromModel);
  const clearModelScope = useInsightsStore((s) => s.clearModelScope);
  const isDirty = useInsightsStore((s) => s.isDirty);
  const saveChartSettings = useInsightsStore((s) => s.saveChartSettings);
  const clearDraftSettings = useInsightsStore((s) => s.clearDraftSettings);
  const dirty = useInsightsStore((s) => Object.keys(s.draftSettings).length > 0);
  const isStoreReady = useInsightsStore(
    (s) => s.csmModelId === modelId && s.csmOrgId === orgId
  );

  const { data: model, isLoading } = useQuery({
    queryKey: ["contextualSimilarityModel", modelId],
    queryFn: () => API.getContextualSimilarityModel(modelId!),
    enabled: !!modelId,
  });

  useEffect(() => {
    if (!modelId || !model || !orgId) return;
    initFromModel(modelId, model, orgId, getCsmInsightsChartIds());
    return () => {
      clearModelScope();
    };
  }, [modelId, model, orgId, initFromModel, clearModelScope]);

  const candidateCanonicalUrls = useMemo(
    () => model?.candidateUrls?.map((c) => c.canonicalUrl) ?? [],
    [model?.candidateUrls]
  );
  const selectedUrls = useMemo(
    () => model?.selectedUrls ?? [],
    [model?.selectedUrls]
  );

  // Detail view shows exactly one chart — only fetch data for that chart.
  const singleChartSet = useMemo(
    () => (chartId ? new Set([chartId]) : new Set<string>()),
    [chartId]
  );

  const { demographics, getBar, getGeo } = useContextualSimilarityInsights({
    modelId,
    candidateCanonicalUrls,
    selectedUrls,
    enabled: !!modelId,
    visibleCharts: singleChartSet,
  });

  const hiddenChartIds = useHiddenInsightChartIds();
  const chartConfig = useMemo(() => {
    const g = MOCKED_GRAPHS.find((graph) => graph.id === chartId);
    return g && !hiddenChartIds.has(g.id) ? g : undefined;
  }, [chartId, hiddenChartIds]);

  const handleSaveSettings = () => {
    saveChartSettings();
    toast.success("Chart settings saved.");
  };

  const handleBack = () => {
    const goBack = () => navigate(`/contextual-similarity/${modelId}/insights`);
    if (isDirty()) {
      confirm({
        title: "Unsaved changes",
        description:
          "You have unsaved changes. Are you sure you want to discard them?",
        onConfirm: () => {
          clearDraftSettings();
          goBack();
        },
      });
    } else {
      goBack();
    }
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
            <Button
              preset="royal"
              onClick={handleSaveSettings}
              className="gap-2"
              disabled={!dirty}
              data-testid="save-settings"
            >
              <Save size={20} />
              <span>Save</span>
            </Button>
          </div>

          <div className="flex-1 p-4">
            <div className="mx-auto max-w-7xl">
              {!chartConfig ? (
                <NotFound onBack={handleBack} />
              ) : isLoading || !model || !isStoreReady ? (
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
                      chartId={chartConfig.id}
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
                      chartId={chartConfig.id}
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
                      chartId={chartConfig.id}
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
