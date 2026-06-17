import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";

import featureImportanceFixture from "./__fixtures__/featureImportance.json";
import gainFixture from "./__fixtures__/gain.json";
import predictionsFixture from "./__fixtures__/predictions.json";
import type {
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
    isPending,
    error,
  } = useQuery({
    queryKey: ["modelReportEvalDict", datasetId, seedId],
    queryFn: () => API.getModelReportEvalDict(datasetId, seedId),
    enabled,
  });

  if (enabled && isPending) {
    return { data: null, loading: true, error: null };
  }

  if (error) {
    return {
      data: null,
      loading: false,
      error: (error as Error).message || "Failed to load",
    };
  }

  return {
    data: evalDict
      ? {
          evalDict,
          gain: gainFixture as GainRow[],
          featureImportance: featureImportanceFixture as FeatureImportanceRow[],
          predictions: predictionsFixture as PredictionRow[],
        }
      : null,
    loading: false,
    error: null,
  };
}
