import type { GainRow } from "../types";
import { chartTheme } from "./chartTheme";
import { DecileLineChart } from "./DecileLineChart";

interface CalibrationChartProps {
  gain: GainRow[];
}

export function CalibrationChart({ gain }: CalibrationChartProps) {
  const sorted = [...gain].sort((a, b) => a.decile - b.decile);
  return (
    <DecileLineChart
      xAxisLabel="User Deciles (1 = highest likelihood)"
      yAxisLabel="Positive Rate"
      yAutoScale
      legendPosition="top-right"
      series={[
        {
          label: "Avg Predicted Probability",
          color: chartTheme.colors.primary,
          values: sorted.map((r) => r.avgPredictedProbability),
        },
        {
          label: "Observed Positive Rate",
          color: chartTheme.colors.secondary,
          values: sorted.map((r) => r.observedPositiveRate),
          dashed: true,
        },
      ]}
    />
  );
}
