import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";

export const getDatasetQueryKey = (datasetId: string) => ["dataset", datasetId];

export const useDatasetQuery = (datasetId: string) => {
  return useQuery({
    queryKey: getDatasetQueryKey(datasetId),
    queryFn: () => API.loadDataset(datasetId),
    enabled: !!datasetId,
  });
};
