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

      // TODO: remove hardcoded flag once backend is ready
      featureFlags.purchase_based_data = true;

      return featureFlags;
    },
  });

  return data || {};
}

export default useOrganizationFeatureFlags;
