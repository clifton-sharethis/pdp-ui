import { useQuery } from "@tanstack/react-query";
import useUserStore from "./useUserStore";
import { API } from "@/lib/services/api";
import predactivLogo from "@/public/predactiv-square-logo.webp";

function useCurrentOrganizationLogo() {
  const { _id: userId, currentOrganization } = useUserStore();
  const query = useQuery({
    queryKey: ["organizations", userId],
    queryFn: () => API.getOrganizations(),
    enabled: !!userId,
    select: (data) => {
      const curOrg = data.items?.find((org) => org._id === currentOrganization?._id);

      if (!curOrg || !curOrg.logo) {
        return predactivLogo.src;
      }

      return curOrg.logo;
    },
  });

  return query;
}

export default useCurrentOrganizationLogo;
