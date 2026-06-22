export interface EvalDict {
  fpr: number[];
  tpr: number[];
  auc: number;
  ap?: number;
  precision?: number[];
  recall?: number[];
  tjurRsq?: number;
  featureImportance?: { title?: string; xlabel?: string };
}

export interface GainRow {
  decile: number;
  gain: number;
  cumulativePositives: number;
  avgPredictedProbability: number;
  observedPositiveRate: number;
  lift?: number;
}

export interface FeatureImportanceRow {
  feature: string;
  importance: number;
}

export interface PredictionRow {
  predictionProbability: number;
  label: 0 | 1;
}

export interface ModelReportData {
  evalDict: EvalDict;
  gain: GainRow[];
  featureImportance: FeatureImportanceRow[];
  predictions: PredictionRow[];
}
