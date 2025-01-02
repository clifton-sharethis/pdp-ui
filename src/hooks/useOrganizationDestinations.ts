import { API } from "@/lib/services/api";
import { useQuery } from "@tanstack/react-query";
import useUserStore from "./useUserStore";

function useOrganizationDestinations() {
  const { _id: userId, currentOrganization } = useUserStore();
  const { data } = useQuery({
    queryKey: ["organizations", userId],
    queryFn: () => API.getOrganizations(),
    enabled: !!userId,
    select: (data) => {
      return data?.items.find((org) => org._id === currentOrganization?._id)?.destinations || [];
    }
  });

  return data || [];
}

export default useOrganizationDestinations;
