import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";

import type {
  EvalDict,
  FeatureImportanceRow,
  GainRow,
  ModelReportData,
  PredictionRow,
} from "./types";

interface UseModelReportDataOptions {
  datasetId: string;
  seedId: string;
  enabled: boolean;
}

export interface UseModelReportDataResult {
  data: ModelReportData | null;
  loading: boolean;
  error: string | null;
  evalDict: EvalDict | undefined;
  evalDictLoading: boolean;
  evalDictError: string | null;
  gain: GainRow[] | undefined;
  gainLoading: boolean;
  gainError: string | null;
  predictions: PredictionRow[] | undefined;
  predictionsLoading: boolean;
  predictionsError: string | null;
  featureImportance: FeatureImportanceRow[] | undefined;
  featureImportanceLoading: boolean;
  featureImportanceError: string | null;
}

export function useModelReportData({
  datasetId,
  seedId,
  enabled,
}: UseModelReportDataOptions): UseModelReportDataResult {
  const {
    data: evalDict,
    isPending: evalDictPending,
    error: evalDictErr,
  } = useQuery({
    queryKey: ["modelReportEvalDict", datasetId, seedId],
    queryFn: () => API.getModelReportEvalDict(datasetId, seedId),
    enabled,
  });

  const {
    data: predictions,
    isPending: predictionsPending,
    error: predictionsErr,
  } = useQuery({
    queryKey: ["modelReportPredictions", datasetId, seedId],
    queryFn: () => API.getModelReportPredictions(datasetId, seedId),
    enabled,
  });

  const {
    data: featureImportance,
    isPending: featureImportancePending,
    error: featureImportanceErr,
  } = useQuery({
    queryKey: ["modelReportFeatureImportance", datasetId, seedId],
    queryFn: () => API.getModelReportFeatureImportance(datasetId, seedId),
    enabled,
  });

  const {
    data: gain,
    isPending: gainPending,
    error: gainErr,
  } = useQuery({
    queryKey: ["modelReportGain", datasetId, seedId],
    queryFn: () => API.getModelReportGain(datasetId, seedId),
    enabled,
  });

  const anyPending =
    enabled &&
    (evalDictPending ||
      predictionsPending ||
      featureImportancePending ||
      gainPending);

  const firstError =
    evalDictErr || predictionsErr || featureImportanceErr || gainErr;

  return {
    data:
      evalDict && predictions && featureImportance && gain
        ? { evalDict, gain, featureImportance, predictions }
        : null,
    loading: anyPending,
    error: firstError
      ? (firstError as Error).message || "Failed to load"
      : null,

    evalDict,
    evalDictLoading: enabled && evalDictPending,
    evalDictError: evalDictErr
      ? (evalDictErr as Error).message || "Failed to load"
      : null,

    gain,
    gainLoading: enabled && gainPending,
    gainError: gainErr
      ? (gainErr as Error).message || "Failed to load"
      : null,

    predictions,
    predictionsLoading: enabled && predictionsPending,
    predictionsError: predictionsErr
      ? (predictionsErr as Error).message || "Failed to load"
      : null,

    featureImportance,
    featureImportanceLoading: enabled && featureImportancePending,
    featureImportanceError: featureImportanceErr
      ? (featureImportanceErr as Error).message || "Failed to load"
      : null,
  };
}
