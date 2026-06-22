import { AxisBottom, AxisLeft } from "@visx/axis";
import { curveLinear } from "@visx/curve";
import { LinearGradient } from "@visx/gradient";
import { GridRows } from "@visx/grid";
import { ParentSize } from "@visx/responsive";
import { scaleLinear } from "@visx/scale";
import { AreaClosed, Circle, LinePath } from "@visx/shape";

import { chartTheme } from "./chartTheme";

export interface DecileSeries {
  label: string;
  color: string;
  values: number[]; // length 10, aligned to deciles 1..10
  dashed?: boolean;
  areaFill?: boolean;
}

interface DecileLineChartProps {
  series: DecileSeries[];
  xAxisLabel: string;
  yAxisLabel: string;
  yDomain?: [number, number];
  yAutoScale?: boolean;
  xTickFormat?: (v: number) => string;
  legendPosition?: "top-left" | "top-right";
}

/**
 * Shared decile-axis line chart used by Gain and Calibration plots.
 * X axis is fixed to deciles 1..10; Y defaults to [0, 1] unless yAutoScale is true.
 */
export function DecileLineChart(props: DecileLineChartProps) {
  return (
    <ParentSize>
      {({ width, height }) =>
        width < 10 ? null : (
          <DecileLineChartInner width={width} height={height} {...props} />
        )
      }
    </ParentSize>
  );
}

function DecileLineChartInner({
  width,
  height,
  series,
  xAxisLabel,
  yAxisLabel,
  yDomain,
  yAutoScale = false,
  xTickFormat = (v) => `${v}`,
  legendPosition = "top-left",
}: DecileLineChartProps & { width: number; height: number }) {
  const { margin, axisStroke, gridStroke, tickLabel, axisLabel } = chartTheme;

  const computedYDomain: [number, number] = yAutoScale
    ? (() => {
        const allVals = series.flatMap((s) => s.values).filter((v) => v != null && isFinite(v));
        const max = Math.max(...allVals, 0);
        return [0, max * 1.05];
      })()
    : yDomain ?? [0, 1];

  const xScale = scaleLinear({
    domain: [1, 10],
    range: [margin.left, width - margin.right],
  });
  const yScale = scaleLinear({
    domain: computedYDomain,
    range: [height - margin.bottom, margin.top],
    nice: true,
  });

  const deciles = Array.from({ length: 10 }, (_, i) => i + 1);

  return (
    <svg width={width} height={height}>
      {series
        .filter((s) => s.areaFill)
        .map((s) => (
          <LinearGradient
            key={`grad-${s.label}`}
            id={`area-${s.label}`}
            from={s.color}
            to={s.color}
            fromOpacity={0.2}
            toOpacity={0.02}
          />
        ))}
      <GridRows
        scale={yScale}
        width={width - margin.left - margin.right}
        left={margin.left}
        stroke={gridStroke}
      />
      {series.map((s) => {
        const points = deciles.map((d, i) => ({ d, v: s.values[i] }));
        return (
          <g key={s.label}>
            {s.areaFill && (
              <AreaClosed
                data={points}
                x={(p) => xScale(p.d)}
                y={(p) => yScale(p.v)}
                yScale={yScale}
                fill={`url(#area-${s.label})`}
                curve={curveLinear}
              />
            )}
            <LinePath
              data={points}
              x={(p) => xScale(p.d)}
              y={(p) => yScale(p.v)}
              stroke={s.color}
              strokeWidth={2}
              strokeDasharray={s.dashed ? "5,4" : undefined}
            />
            {points.map((p) => (
              <Circle
                key={`${s.label}-${p.d}`}
                cx={xScale(p.d)}
                cy={yScale(p.v)}
                r={3}
                fill={s.color}
              />
            ))}
          </g>
        );
      })}
      <AxisBottom
        top={height - margin.bottom}
        scale={xScale}
        numTicks={10}
        tickFormat={(v) => xTickFormat(v as number)}
        stroke={axisStroke}
        tickStroke={axisStroke}
        tickLabelProps={() => ({ ...tickLabel, textAnchor: "middle" as const, dy: "0.25em" })}
      />
      <AxisLeft
        left={margin.left}
        scale={yScale}
        numTicks={5}
        stroke={axisStroke}
        tickStroke={axisStroke}
        tickLabelProps={() => ({ ...tickLabel, textAnchor: "end" as const, dx: "-0.25em", dy: "0.25em" })}
      />
      <text x={width / 2} y={height - 6} textAnchor="middle" {...axisLabel}>
        {xAxisLabel}
      </text>
      <text
        transform={`translate(12, ${height / 2}) rotate(-90)`}
        textAnchor="middle"
        {...axisLabel}
      >
        {yAxisLabel}
      </text>
      {(() => {
        const maxLabelWidth = Math.max(
          ...series.map((s) => s.label.length * 6.2)
        );
        const legendW = maxLabelWidth + 36;
        const legendH = series.length * 18 + 8;
        const lx =
          legendPosition === "top-right"
            ? width - margin.right - legendW - 2
            : margin.left + 8;
        return (
          <g transform={`translate(${lx}, ${margin.top + 2})`}>
            <rect
              width={legendW}
              height={legendH}
              rx={3}
              fill="white"
              stroke={gridStroke}
            />
            {series.map((s, i) => (
              <g key={s.label} transform={`translate(8, ${i * 18 + 8})`}>
                <line
                  x1={0}
                  x2={18}
                  y1={4}
                  y2={4}
                  stroke={s.color}
                  strokeWidth={2}
                  strokeDasharray={s.dashed ? "5,4" : undefined}
                />
                {!s.dashed && (
                  <circle cx={9} cy={4} r={3} fill={s.color} />
                )}
                <text x={24} y={8} fontSize={10} fill="#333">
                  {s.label}
                </text>
              </g>
            ))}
          </g>
        );
      })()}
    </svg>
  );
}
