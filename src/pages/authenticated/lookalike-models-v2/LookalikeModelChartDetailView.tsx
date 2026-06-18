import { ArrowLeft, Loader2 } from "lucide-react";
import { useMemo, type ReactNode } from "react";

import { MOCKED_GRAPHS } from "@/features/insights/chart-configs";
import {
  InsightsFieldBody,
  type InsightsFieldResponse,
} from "@/features/insights/components/InsightsFieldBody";
import type {
  DemographicChartType,
  DemographicsInsightsData,
} from "@/models/DemographicsInsightsData";
import type { LookalikeModelV2 } from "@/models/LookalikeModelV2";

import {
  LAM_INSIGHTS_BAR_FIELDS,
  LAM_INSIGHTS_GEO_FIELDS,
  lamBarFieldIndex,
  lamGeoFieldIndex,
  useLookalikeModelInsights,
} from "./useLookalikeModelInsights";
import SingleDemographicTile from "../conversation/custom-insights/SingleDemographicTile";

type BarField = (typeof LAM_INSIGHTS_BAR_FIELDS)[number];
type GeoField = (typeof LAM_INSIGHTS_GEO_FIELDS)[number];

function isBarField(field: string): field is BarField {
  return (LAM_INSIGHTS_BAR_FIELDS as readonly string[]).includes(field);
}

function isGeoField(field: string): field is GeoField {
  return (LAM_INSIGHTS_GEO_FIELDS as readonly string[]).includes(field);
}

function wrapRaw(raw: unknown): InsightsFieldResponse {
  return { data: raw, selectedData: [] };
}

function CenteredSpinner() {
  return (
    <div className="grid h-full w-full place-items-center py-16">
      <Loader2 className="animate-spin text-royal" size={32} />
    </div>
  );
}

function DataError() {
  return (
    <div className="grid w-full place-items-center rounded-md border border-red-600 bg-red-50 p-4 text-center text-p">
      There was an error trying to get your data, please try again or contact
      support.
    </div>
  );
}

export function LookalikeModelChartDetailView({
  model,
  chartId,
  onBack,
}: {
  model: LookalikeModelV2;
  chartId: string;
  onBack: () => void;
}) {
  // Detail view shows exactly one chart — only fetch data for that chart.
  const singleChartSet = useMemo(() => new Set([chartId]), [chartId]);

  const { demographics, getBar, getGeo } = useLookalikeModelInsights({
    modelId: model._id,
    enabled: true,
    visibleCharts: singleChartSet,
  });

  const chartConfig = useMemo(
    () => MOCKED_GRAPHS.find((g) => g.id === chartId),
    [chartId]
  );

  let body: ReactNode;
  if (!chartConfig) {
    body = <p className="text-p text-neutral-500">Chart not found</p>;
  } else if (chartConfig.type === "demographics") {
    if (demographics.isPending) {
      body = <CenteredSpinner />;
    } else {
      const demoBlob = demographics.data as DemographicsInsightsData | undefined;
      body =
        demographics.isError || !demoBlob ? (
          <DataError />
        ) : (
          <SingleDemographicTile
            externalDemographicsData={demoBlob}
            audienceLabel={model.name}
            demographicType={chartConfig.field as DemographicChartType}
            title={chartConfig.title}
            description={chartConfig.description}
            chartId={chartConfig.id}
            detailView={true}
            useConversationStoreForVisibility={false}
          />
        );
    }
  } else if (chartConfig.type === "bar" && isBarField(chartConfig.field)) {
    const q = getBar(lamBarFieldIndex(chartConfig.field));
    body =
      q.isPending ? (
        <CenteredSpinner />
      ) : q.isError || q.data === undefined ? (
        <DataError />
      ) : (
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
  } else if (chartConfig.type === "geo_map" && isGeoField(chartConfig.field)) {
    const q = getGeo(lamGeoFieldIndex(chartConfig.field));
    body =
      q.isPending ? (
        <CenteredSpinner />
      ) : q.isError || q.data === undefined ? (
        <DataError />
      ) : (
        <InsightsFieldBody
          field={chartConfig.field}
          metric={chartConfig.metric}
          type={chartConfig.type}
          title={chartConfig.title}
          description={chartConfig.description}
          data={wrapRaw(q.data)}
          chartId={chartConfig.id}
          detailView={true}
          useConversationStoreForVisibility={false}
        />
      );
  } else {
    body = <p className="text-p text-neutral-500">Chart not found</p>;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto custom-scrollbar">
      <div className="flex items-center justify-between bg-white p-4 pb-0">
        <button
          onClick={onBack}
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
        <div className="mx-auto max-w-7xl">{body}</div>
      </div>
    </div>
  );
}
