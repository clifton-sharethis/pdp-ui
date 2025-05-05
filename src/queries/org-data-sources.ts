import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";

export const getOrgDataSourcesQueryKey = (orgId?: string) => [
  "org-data-sources",
  orgId
];

export const useOrgDataSourcesQuery = (orgId?: string) => {
  return useQuery({
    queryKey: getOrgDataSourcesQueryKey(orgId),
    queryFn: () => API.loadOrgDataSources(orgId),
    enabled: !!orgId,
  });
};
