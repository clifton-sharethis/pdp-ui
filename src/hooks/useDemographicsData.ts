import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { DemographicsInsightsData } from "@/models/DemographicsInsightsData";

interface UseDemographicsDataOptions {
  conversation: Conversation;
  enabled?: boolean;
}

export function useDemographicsData({
  conversation,
  enabled = true,
}: UseDemographicsDataOptions) {
  return useQuery<DemographicsInsightsData>({
    queryKey: [
      "dashboardData",
      "demographics",
      conversation._id,
      conversation?.audience?.keywords,
      conversation?.audience?.countries,
      conversation?.dataSource,
      conversation?.name,
      conversation?.updatedAt,
    ],
    queryFn: async () => {
      const response = await API.getDemographics(conversation._id);
      return response;
    },
    enabled: enabled && !!conversation._id && !!conversation?.audience,
    refetchOnWindowFocus: false,
  });
}
