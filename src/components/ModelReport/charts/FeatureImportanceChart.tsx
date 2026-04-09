import { AxisBottom, AxisLeft } from "@visx/axis";
import { GridColumns } from "@visx/grid";
import { Group } from "@visx/group";
import { ParentSize } from "@visx/responsive";
import { scaleBand, scaleLinear } from "@visx/scale";
import { Bar } from "@visx/shape";

import type { FeatureImportanceRow } from "../types";
import { chartTheme } from "./chartTheme";

interface FeatureImportanceChartProps {
  data: FeatureImportanceRow[];
  xLabel?: string;
  numFeatures?: number;
}

export function FeatureImportanceChart({
  data,
  xLabel = "Importance Score",
  numFeatures = 20,
}: FeatureImportanceChartProps) {
  const sorted = [...data]
    .sort((a, b) => Math.abs(b.importance) - Math.abs(a.importance))
    .slice(0, numFeatures);

  return (
    <ParentSize>
      {({ width, height }) =>
        width < 10 ? null : (
          <FeatureImportanceInner
            width={width}
            height={height}
            data={sorted}
            xLabel={xLabel}
          />
        )
      }
    </ParentSize>
  );
}

function FeatureImportanceInner({
  width,
  height,
  data,
  xLabel,
}: {
  width: number;
  height: number;
  data: FeatureImportanceRow[];
  xLabel: string;
}) {
  const { axisStroke, gridStroke, tickLabel, axisLabel, colors } = chartTheme;
  const longestFeature = data.reduce(
    (max, d) => Math.max(max, d.feature.length),
    0
  );
  const leftPad = Math.min(Math.max(longestFeature * 6.2, 80), 220);
  const margin = { top: 12, right: 24, bottom: 40, left: leftPad };

  const values = data.map((d) => d.importance);
  const hasNegative = values.some((v) => v < 0);
  const maxAbs = Math.max(...values.map((v) => Math.abs(v)), 0.0001);
  const xDomain: [number, number] = hasNegative
    ? [-maxAbs * 1.05, maxAbs * 1.05]
    : [0, maxAbs * 1.05];

  const xScale = scaleLinear({
    domain: xDomain,
    range: [margin.left, width - margin.right],
    nice: true,
  });
  const yScale = scaleBand({
    domain: data.map((d) => d.feature),
    range: [margin.top, height - margin.bottom],
    padding: 0.2,
  });

  const zeroX = xScale(0);

  return (
    <svg width={width} height={height}>
      <defs>
        <linearGradient id="fi-positive-gradient" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor={colors.gradientStart} />
          <stop offset="100%" stopColor={colors.gradientEnd} />
        </linearGradient>
      </defs>
      <GridColumns
        scale={xScale}
        top={margin.top}
        height={height - margin.top - margin.bottom}
        stroke={gridStroke}
      />
      <Group>
        {data.map((d) => {
          const barY = yScale(d.feature)!;
          const barHeight = yScale.bandwidth();
          const x = d.importance >= 0 ? zeroX : xScale(d.importance);
          const barWidth = Math.abs(xScale(d.importance) - zeroX);
          return (
            <Bar
              key={d.feature}
              x={x}
              y={barY}
              width={Math.max(barWidth, 1)}
              height={barHeight}
              fill={
                d.importance >= 0
                  ? "url(#fi-positive-gradient)"
                  : colors.negative
              }
              rx={2}
            />
          );
        })}
      </Group>
      <line
        x1={zeroX}
        x2={zeroX}
        y1={margin.top}
        y2={height - margin.bottom}
        stroke="#000"
        strokeDasharray="3,3"
        strokeWidth={1}
      />
      <AxisBottom
        top={height - margin.bottom}
        scale={xScale}
        numTicks={5}
        stroke={axisStroke}
        tickStroke={axisStroke}
        tickLabelProps={() => ({
          ...tickLabel,
          textAnchor: "middle" as const,
          dy: "0.25em",
        })}
      />
      <AxisLeft
        left={margin.left}
        scale={yScale}
        stroke={axisStroke}
        tickStroke={axisStroke}
        tickLabelProps={() => ({
          ...tickLabel,
          textAnchor: "end" as const,
          dx: "-0.25em",
          dy: "0.3em",
        })}
      />
      <text
        x={(margin.left + width - margin.right) / 2}
        y={height - 6}
        textAnchor="middle"
        {...axisLabel}
      >
        {xLabel}
      </text>
    </svg>
  );
}
