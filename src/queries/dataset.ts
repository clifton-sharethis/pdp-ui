import { useQuery, UseQueryResult } from "@tanstack/react-query";

import useCrudQuery, { CrudQuery, getCrudQueryKey } from "@/hooks/useCrudQuery";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { API } from "@/lib/services/api";
import { Dataset } from "@/models/Dataset";

const datasetsListQueryConfig: CrudQuery = {
  endpoint: "datasets",
  params: {
    sortBy: {
      key: "createdAt",
      direction: "desc",
    },
    fields: ["_id", "name", "category", "description"],
    filters: { status: "created" },
    limit: 5,
  },
  options: {
    keyPrefix: ["datasets", "list"],
  },
};

const datasetsSearchQueryConfig: CrudQuery = {
  endpoint: "datasets",
  params: {
    sortBy: {
      key: "createdAt",
      direction: "desc",
    },
    fields: [
      "_id",
      "name",
      "category",
      "description",
      "history",
      "created_by.email",
      "created_at",
      "updated_at",
    ],
    filters: { status: "created" },
  },
  options: {
    keyPrefix: ["datasets", "search"],
  },
};

export const getDatasetQueryKey = (datasetId: string) => ["dataset", datasetId];
export const getDatasetsQueryKey = () => ["datasets"];
export const getDatasetsListQueryKey = () =>
  getCrudQueryKey(datasetsListQueryConfig);
export const getDatasetsSearchQueryKey = () =>
  getCrudQueryKey(datasetsSearchQueryConfig);

export const useDatasetQuery = (datasetId: string): UseQueryResult<Dataset> => {
  return useQuery({
    queryKey: getDatasetQueryKey(datasetId),
    queryFn: () => API.loadDataset(datasetId),
    enabled: !!datasetId,
  });
};

export const useDatasetsListQuery = () => {
  const featureFlags = useOrganizationFeatureFlags();
  const { endpoint, params, options } = datasetsListQueryConfig;
  if (options) {
    options.enabled = featureFlags?.data_onboarding || false;
  }
  return useCrudQuery<Dataset>(endpoint, params, options);
};

export const useDatasetsSearchQuery = () => {
  const featureFlags = useOrganizationFeatureFlags();
  const { endpoint, params, options } = datasetsSearchQueryConfig;
  if (options) {
    options.enabled = featureFlags?.data_onboarding || false;
  }
  return useCrudQuery<Dataset>(endpoint, params, options);
};
