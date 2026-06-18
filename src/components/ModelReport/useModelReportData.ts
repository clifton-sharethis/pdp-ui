import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";

import type { ModelReportData } from "./types";

interface UseModelReportDataOptions {
  datasetId: string;
  seedId: string;
  enabled: boolean;
}

interface UseModelReportDataResult {
  data: ModelReportData | null;
  loading: boolean;
  error: string | null;
}

export function useModelReportData({
  datasetId,
  seedId,
  enabled,
}: UseModelReportDataOptions): UseModelReportDataResult {
  const {
    data: evalDict,
    isPending: evalDictPending,
    error: evalDictError,
  } = useQuery({
    queryKey: ["modelReportEvalDict", datasetId, seedId],
    queryFn: () => API.getModelReportEvalDict(datasetId, seedId),
    enabled,
  });

  const {
    data: predictions,
    isPending: predictionsPending,
    error: predictionsError,
  } = useQuery({
    queryKey: ["modelReportPredictions", datasetId, seedId],
    queryFn: () => API.getModelReportPredictions(datasetId, seedId),
    enabled,
  });

  const {
    data: featureImportance,
    isPending: featureImportancePending,
    error: featureImportanceError,
  } = useQuery({
    queryKey: ["modelReportFeatureImportance", datasetId, seedId],
    queryFn: () => API.getModelReportFeatureImportance(datasetId, seedId),
    enabled,
  });

  const {
    data: gain,
    isPending: gainPending,
    error: gainError,
  } = useQuery({
    queryKey: ["modelReportGain", datasetId, seedId],
    queryFn: () => API.getModelReportGain(datasetId, seedId),
    enabled,
  });

  if (
    enabled &&
    (evalDictPending || predictionsPending || featureImportancePending || gainPending)
  ) {
    return { data: null, loading: true, error: null };
  }

  const error = evalDictError || predictionsError || featureImportanceError || gainError;
  if (error) {
    return {
      data: null,
      loading: false,
      error: (error as Error).message || "Failed to load",
    };
  }

  return {
    data: evalDict && predictions && featureImportance && gain
      ? { evalDict, gain, featureImportance, predictions }
      : null,
    loading: false,
    error: null,
  };
}
