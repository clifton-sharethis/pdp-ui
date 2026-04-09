export interface EvalDict {
  fpr: number[];
  tpr: number[];
  auc: number;
  ap?: number;
  precision?: number[];
  recall?: number[];
  tjur_rsq?: number;
  feature_importance?: { title?: string; xlabel?: string };
}

export interface GainRow {
  decile: number;
  gain: number;
  random: number;
  avg_pred_prob: number;
  obs_pos_rate: number;
  lift?: number;
}

export interface FeatureImportanceRow {
  feature: string;
  importance: number;
}

export interface PredictionRow {
  prediction_probability: number;
  label: 0 | 1;
}

export interface ModelReportData {
  evalDict: EvalDict;
  gain: GainRow[];
  featureImportance: FeatureImportanceRow[];
  predictions: PredictionRow[];
}
