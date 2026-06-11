import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";
import { useUserStore } from "@/stores/use-user-store";

export type FeatureFlags = Record<string, boolean>;

function useOrganizationFeatureFlags() {
  const { _id: userId, currentOrganization } = useUserStore();
  const { data } = useQuery({
    queryKey: ["organizations", userId],
    queryFn: () => API.getOrganizations(),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
    select: (data) => {
      const curOrg = data.items?.find(
        (org) => org._id === currentOrganization?._id
      );
      const flags = curOrg?.features || [];

      const featureFlags = flags.reduce((acc, flag) => {
        acc[flag.name] = flag.toggle;

        return acc;
      }, {} as FeatureFlags);

      featureFlags.purchase_based_data = curOrg?.purchaseBasedData ?? false;
      featureFlags.syndicated_audiences = curOrg?.taxonomyFeatures?.enabled ?? false;
      // Preferred source is the dedicated org-record field; fall back to the
      // dynamic features array for backward compatibility.
      featureFlags.disable_audience_builder =
        curOrg?.disableAudienceBuilder ??
        featureFlags.disable_audience_builder ??
        false;
      featureFlags.hide_pending_data_insights =
        curOrg?.hidePendingDataInsights ??
        featureFlags.hide_pending_data_insights ??
        false;

      return featureFlags;
    },
  });

  return data || {};
}

export default useOrganizationFeatureFlags;
