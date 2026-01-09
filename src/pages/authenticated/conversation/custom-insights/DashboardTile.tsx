import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { useChartState } from "@/hooks/useChartState";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import {
  GraphMetric,
  GraphType,
  isBarGraph,
  isCategoryBarGraph,
  isDataError,
  isLineGraph,
} from "@/models/HistoryItem/Graph";

import BarGraphTile from "./BarGraphTile";
import CategoryGraphTile from "./CategoriesGraphTile";
import LineGraphTile from "./LineGraphTile";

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
  const { isHidden } = useChartState(chartId);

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
      if (isEmptyConversation) {
        const response = await API.getDataSourceInsightsQuery(
          conversation._id,
          {
            field,
            metric,
            type,
          }
        );
        return response;
      }
      const response = await API.getEnhancedQuery(conversation._id, {
        field,
        metric,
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
  };

  if (isDataError(graphProps)) {
    return (
      <div className="p-4 text-p bg-red-50 border border-red-600 rounded-md w-full text-center grid place-items-center">
        There was an error trying to get your data, please try again or contact
        support.
      </div>
    );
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
