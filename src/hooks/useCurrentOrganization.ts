import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";
import { Organization } from "@/models/Organization";
import { useUserStore } from "@/stores/use-user-store";

function useCurrentOrganization() {
  const { _id: userId, currentOrganization } = useUserStore();

  const query = useQuery({
    queryKey: ["organizations", "current", userId, currentOrganization?._id],
    queryFn: API.getOrganizations,
    enabled: !!userId && !!currentOrganization?._id,
    structuralSharing: false,
    select: (
      data
    ): {
      organization?: Organization;
      logo: string;
    } => {
      const org = data.items?.find(
        (org) => org._id === currentOrganization?._id
      );

      const logo = org?.logo || "/predactiv-square-logo.webp";

      return {
        organization: org,
        logo,
      };
    },
  });

  return query;
}

export default useCurrentOrganization;
