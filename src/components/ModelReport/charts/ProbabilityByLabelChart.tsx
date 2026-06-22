import { AxisBottom, AxisLeft } from "@visx/axis";
import { GridRows } from "@visx/grid";
import { ParentSize } from "@visx/responsive";
import { scaleBand, scaleLinear } from "@visx/scale";

import type { PredictionRow } from "../types";
import { chartTheme } from "./chartTheme";

interface ProbabilityByLabelChartProps {
  predictions: PredictionRow[];
}

interface BoxStats {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  outliers: number[];
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  return sorted[base + 1] !== undefined
    ? sorted[base] + rest * (sorted[base + 1] - sorted[base])
    : sorted[base];
}

function computeBox(values: number[]): BoxStats {
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const lower = q1 - 1.5 * iqr;
  const upper = q3 + 1.5 * iqr;
  const inliers = sorted.filter((v) => v >= lower && v <= upper);
  const outliers = sorted.filter((v) => v < lower || v > upper);
  return {
    min: inliers[0] ?? sorted[0] ?? 0,
    q1,
    median: quantile(sorted, 0.5),
    q3,
    max: inliers[inliers.length - 1] ?? sorted[sorted.length - 1] ?? 0,
    outliers,
  };
}

export function ProbabilityByLabelChart({
  predictions,
}: ProbabilityByLabelChartProps) {
  const label0 = predictions
    .filter((p) => p.label === 0)
    .map((p) => p.predictionProbability);
  const label1 = predictions
    .filter((p) => p.label === 1)
    .map((p) => p.predictionProbability);

  const { colors } = chartTheme;
  const boxes = [
    { label: "0", stats: computeBox(label0), color: colors.boxLabel0 },
    { label: "1", stats: computeBox(label1), color: colors.boxLabel1 },
  ];

  return (
    <ParentSize>
      {({ width, height }) =>
        width < 10 ? null : (
          <ProbabilityByLabelInner
            width={width}
            height={height}
            boxes={boxes}
          />
        )
      }
    </ParentSize>
  );
}

function ProbabilityByLabelInner({
  width,
  height,
  boxes,
}: {
  width: number;
  height: number;
  boxes: { label: string; stats: BoxStats; color: string }[];
}) {
  const { margin, axisStroke, gridStroke, tickLabel, axisLabel } = chartTheme;

  const xScale = scaleBand({
    domain: boxes.map((b) => b.label),
    range: [margin.left, width - margin.right],
    padding: 0.5,
  });
  const yScale = scaleLinear({
    domain: [0, 1],
    range: [height - margin.bottom, margin.top],
  });

  const bandWidth = xScale.bandwidth();

  return (
    <svg width={width} height={height}>
      <GridRows
        scale={yScale}
        width={width - margin.left - margin.right}
        left={margin.left}
        stroke={gridStroke}
      />
      {boxes.map((b) => {
        const cx = (xScale(b.label) ?? 0) + bandWidth / 2;
        const boxX = cx - bandWidth / 2;
        const q1Y = yScale(b.stats.q1);
        const q3Y = yScale(b.stats.q3);
        const medianY = yScale(b.stats.median);
        const maxY = yScale(b.stats.max);
        const minY = yScale(b.stats.min);
        return (
          <g key={b.label}>
            {/* whiskers */}
            <line x1={cx} x2={cx} y1={maxY} y2={q3Y} stroke="#333" />
            <line x1={cx} x2={cx} y1={q1Y} y2={minY} stroke="#333" />
            <line
              x1={cx - bandWidth / 4}
              x2={cx + bandWidth / 4}
              y1={maxY}
              y2={maxY}
              stroke="#333"
            />
            <line
              x1={cx - bandWidth / 4}
              x2={cx + bandWidth / 4}
              y1={minY}
              y2={minY}
              stroke="#333"
            />
            {/* box */}
            <rect
              x={boxX}
              y={q3Y}
              width={bandWidth}
              height={Math.max(q1Y - q3Y, 1)}
              fill={b.color}
              fillOpacity={0.6}
              stroke={b.color}
              rx={2}
            />
            {/* median */}
            <line
              x1={boxX}
              x2={boxX + bandWidth}
              y1={medianY}
              y2={medianY}
              stroke="#111"
              strokeWidth={2}
            />
            {/* outliers */}
            {b.stats.outliers.map((v, i) => (
              <circle
                key={`outlier-${i}`}
                cx={cx}
                cy={yScale(v)}
                r={3}
                fill="none"
                stroke="#555"
                strokeWidth={1}
              />
            ))}
          </g>
        );
      })}
      <AxisBottom
        top={height - margin.bottom}
        scale={xScale}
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
        numTicks={5}
        stroke={axisStroke}
        tickStroke={axisStroke}
        tickLabelProps={() => ({
          ...tickLabel,
          textAnchor: "end" as const,
          dx: "-0.25em",
          dy: "0.25em",
        })}
      />
      <text x={width / 2} y={height - 6} textAnchor="middle" {...axisLabel}>
        Label
      </text>
      <text
        transform={`translate(12, ${height / 2}) rotate(-90)`}
        textAnchor="middle"
        {...axisLabel}
      >
        Prediction Probability
      </text>
    </svg>
  );
}
