import { useEffect, useState } from "react";

import evalDictFixture from "./__fixtures__/evalDict.json";
import featureImportanceFixture from "./__fixtures__/featureImportance.json";
import gainFixture from "./__fixtures__/gain.json";
import predictionsFixture from "./__fixtures__/predictions.json";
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

interface UseModelReportDataResult {
  data: ModelReportData | null;
  loading: boolean;
  error: string | null;
}

/**
 * Loads model-report chart data.
 *
 * TODO: swap fixture loading for real API calls once the backend exposes
 * raw eval data (currently only SVGs are served via
 * `API.downloadModelPlotSvg`). Keeping the hook signature stable so callers
 * don't need to change when that lands.
 */
export function useModelReportData({
  enabled,
}: UseModelReportDataOptions): UseModelReportDataResult {
  const [state, setState] = useState<UseModelReportDataResult>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: true, error: null });
      return;
    }

    setState({
      data: {
        evalDict: evalDictFixture as unknown as EvalDict,
        gain: gainFixture as GainRow[],
        featureImportance: featureImportanceFixture as FeatureImportanceRow[],
        predictions: predictionsFixture as PredictionRow[],
      },
      loading: false,
      error: null,
    });
  }, [enabled]);

  return state;
}
