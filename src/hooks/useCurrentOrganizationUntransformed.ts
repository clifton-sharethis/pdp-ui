import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";
import { OrganizationUntransformed } from "@/models/Organization";
import { useUserStore } from "@/stores/use-user-store";

function useCurrentOrganizationUntransformed() {
  const { _id: userId, currentOrganization } = useUserStore();

  const query = useQuery({
    queryKey: [
      "organizations",
      "current",
      "untransformed",
      userId,
      currentOrganization?._id,
    ],
    queryFn: API.getOrganizationsUntransformed,
    enabled: !!userId && !!currentOrganization?._id,
    staleTime: 5 * 60 * 1000,
    structuralSharing: false,
    select: (
      data
    ): {
      organization?: OrganizationUntransformed;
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

export default useCurrentOrganizationUntransformed;
