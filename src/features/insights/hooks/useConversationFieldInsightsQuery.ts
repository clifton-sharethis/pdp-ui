import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import {
  GraphMetric,
  GraphType,
} from "@/models/HistoryItem/Graph";
import { useChartVisibility } from "@/stores/use-insights-store";

export function useConversationFieldInsightsQuery({
  conversation,
  field,
  metric,
  type,
  isEmptyConversation,
  chartId,
}: {
  conversation: Conversation;
  field: string;
  metric: GraphMetric;
  type: GraphType;
  isEmptyConversation: boolean;
  chartId: string;
}) {
  const { isHidden } = useChartVisibility(chartId);
  const isGeoChart = field === "geo_iso" || field === "geo_subiso";

  return useQuery({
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
}
