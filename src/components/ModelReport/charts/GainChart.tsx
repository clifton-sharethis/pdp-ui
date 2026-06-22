import type { GainRow } from "../types";
import { chartTheme } from "./chartTheme";
import { DecileLineChart } from "./DecileLineChart";

interface GainChartProps {
  gain: GainRow[];
}

export function GainChart({ gain }: GainChartProps) {
  const sorted = [...gain].sort((a, b) => a.decile - b.decile);
  return (
    <DecileLineChart
      xAxisLabel="Percentage of Users Targeted (Highest → Lowest)"
      yAxisLabel="% of Actual Positives Captured"
      xTickFormat={(v) => (v / 10).toFixed(1)}
      series={[
        {
          label: "Model",
          color: chartTheme.colors.primary,
          values: sorted.map((r) => r.gain),
          areaFill: true,
        },
        {
          label: "Random",
          color: chartTheme.colors.reference,
          values: sorted.map((r) => r.decile / 10),
          dashed: true,
        },
      ]}
    />
  );
}
