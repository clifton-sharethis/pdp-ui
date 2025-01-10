import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";
import { useUserStore } from "@/stores/use-user-store";

function useCurrentOrganizationLogo() {
  const { _id: userId, currentOrganization } = useUserStore();
  const query = useQuery({
    queryKey: ["organizations", userId],
    queryFn: () => API.getOrganizations(),
    enabled: !!userId,
    select: (data) => {
      const curOrg = data.items?.find(
        (org) => org._id === currentOrganization?._id
      );

      if (!curOrg || !curOrg.logo) {
        return "/predactiv-square-logo.webp";
      }

      return curOrg.logo;
    },
  });

  return query;
}

export default useCurrentOrganizationLogo;
