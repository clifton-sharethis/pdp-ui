import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import {
  GraphMetric,
  GraphType,
  isBarGraph,
  isCategoryBarGraph,
  isDataError,
  isLineGraph,
  isSubISOGraph,
  isWorldMapGraph,
} from "@/models/HistoryItem/Graph";
import { useChartVisibility } from "@/stores/use-insights-store";

import BarGraphTile from "./BarGraphTile";
import CategoryGraphTile from "./CategoriesGraphTile";
import GeoMapTile from "./GeoMapTile";
import LineGraphTile from "./LineGraphTile";
import USStatesTile from "./USStatesTile";

interface DashboardTileProps {
  field: string;
  metric: GraphMetric;
  type: GraphType;
  title: string;
  description: string;
  conversation: Conversation;
  isEmptyConversation?: boolean;
  disabled?: boolean;
  chartId: string;
  detailView?: boolean;
}

const DashboardTile = ({
  field,
  metric,
  type,
  title,
  description,
  conversation,
  isEmptyConversation = true,
  disabled = false,
  chartId,
  detailView = false,
}: DashboardTileProps) => {
  const { isHidden } = useChartVisibility(chartId);

  const isGeoChart = field === "geo_iso" || field === "geo_subiso";

  const { data, isLoading, isError } = useQuery({
    queryKey: [
      "dashboardData",
      conversation._id,
      field,
      metric,
      type,
      conversation?.audience.keywords,
      conversation?.audience.countries,
      conversation?.dataSource,
      conversation?.name,
      conversation?.updatedAt,
    ],
    queryFn: async () => {
      // Geo fields only support total metric, never overindex
      const effectiveMetric = isGeoChart ? "total" : metric;

      if (isEmptyConversation && !isGeoChart) {
        const response = await API.getDataSourceInsightsQuery(
          conversation._id,
          {
            field,
            metric: effectiveMetric,
            type,
          }
        );
        return response;
      }

      if (isGeoChart) {
        const response = await API.queryConversation(conversation._id, {
          field,
          metric: effectiveMetric,
          type,
        });
        return { data: response, selectedData: [] };
      }

      const response = await API.getEnhancedQuery(conversation._id, {
        field,
        metric: effectiveMetric,
        type,
      });
      return response;
    },
    enabled:
      !isHidden &&
      !!conversation._id &&
      !!field &&
      !!type &&
      !!conversation?.audience,
    refetchOnWindowFocus: false,
  });

  if (isHidden) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="p-4 text-p border border-neutral-400 rounded-md w-full text-center grid place-items-center min-h-[640px]">
        <Loader2 className="animate-spin text-royal" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-4 text-p bg-red-50 border border-red-600 rounded-md w-full text-center grid place-items-center">
        There was an error trying to get your data, please try again or contact
        support.
      </div>
    );
  }

  const graphProps = {
    data: data.data,
    selectedData: data.selectedData,
    field,
    metric,
    type,
    title: data.title || title,
    description: data.description || description,
    disabled,
    chartId,
    detailView,
    ...(field === "geo_subiso" && { geoLevel: "subiso" as const }),
  };

  if (isDataError(graphProps)) {
    return (
      <div className="p-4 text-p bg-red-50 border border-red-600 rounded-md w-full text-center grid place-items-center">
        There was an error trying to get your data, please try again or contact
        support.
      </div>
    );
  }

  // Use field/type check for geo charts since graphProps has extra properties
  // that cause Zod validation to fail (selectedData, disabled, chartId, detailView)
  if (field === "geo_iso" && type === "geo_map") {
    return <GeoMapTile {...(graphProps as any)} />;
  }

  if (isWorldMapGraph(graphProps)) {
    return <GeoMapTile {...graphProps} />;
  }

  if (isSubISOGraph(graphProps)) {
    return <USStatesTile {...graphProps} />;
  }

  if (isLineGraph(graphProps)) {
    return <LineGraphTile {...graphProps} />;
  }

  if (isCategoryBarGraph(graphProps)) {
    return <CategoryGraphTile {...graphProps} />;
  }

  if (isBarGraph(graphProps)) {
    return <BarGraphTile {...graphProps} />;
  }

  return null;
};

export default DashboardTile;
