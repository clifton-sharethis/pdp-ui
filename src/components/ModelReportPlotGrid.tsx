import { Loader2 } from "lucide-react";
import React, { memo } from "react";

import Card from "@/components/Card";
import { CalibrationChart } from "@/components/ModelReport/charts/CalibrationChart";
import { FeatureImportanceChart } from "@/components/ModelReport/charts/FeatureImportanceChart";
import { GainChart } from "@/components/ModelReport/charts/GainChart";
import { ProbabilityByLabelChart } from "@/components/ModelReport/charts/ProbabilityByLabelChart";
import { RocCurveChart } from "@/components/ModelReport/charts/RocCurveChart";
import { useModelReportData } from "@/components/ModelReport/useModelReportData";

interface ModelReportPlotGridProps {
  datasetId: string;
  seedId: string;
  isExpanded: boolean;
}

export const ModelReportPlotGrid = memo(function ModelReportPlotGrid({
  datasetId,
  seedId,
  isExpanded,
}: ModelReportPlotGridProps) {
  const { data, loading, error } = useModelReportData({
    datasetId,
    seedId,
    enabled: isExpanded,
  });

  const plots: { key: string; label: string; node: React.ReactNode }[] = [
    {
      key: "auc",
      label: "Receiver Operating Characteristic (ROC)",
      node: data ? <RocCurveChart evalDict={data.evalDict} /> : null,
    },
    {
      key: "calibration",
      label: "Calibration Plot",
      node: data ? <CalibrationChart gain={data.gain} /> : null,
    },
    {
      key: "gain",
      label: "Gain Chart",
      node: data ? <GainChart gain={data.gain} /> : null,
    },
    {
      key: "probability_by_label_box",
      label: "Prediction Probability Distribution by Label",
      node: data ? (
        <ProbabilityByLabelChart predictions={data.predictions} />
      ) : null,
    },
    {
      key: "feature_importance",
      label:
        data?.evalDict.feature_importance?.title ?? "Feature Importance",
      node: data ? (
        <FeatureImportanceChart
          data={data.featureImportance}
          xLabel={
            data.evalDict.feature_importance?.xlabel ?? "Importance Score"
          }
        />
      ) : null,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-4">
      {plots.map((plot) => (
        <Card
          key={plot.key}
          variant="outer"
          label={plot.label}
          className="aspect-square overflow-hidden"
          contentClassName="flex-1 flex items-center justify-center overflow-hidden p-2 px-2"
        >
          {loading ? (
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          ) : error ? (
            <p className="text-sm text-red-500">{error}</p>
          ) : (
            plot.node
          )}
        </Card>
      ))}
    </div>
  );
});
