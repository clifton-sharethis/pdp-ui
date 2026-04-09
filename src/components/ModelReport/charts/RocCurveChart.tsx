import { AxisBottom, AxisLeft } from "@visx/axis";
import { LinearGradient } from "@visx/gradient";
import { GridColumns, GridRows } from "@visx/grid";
import { Group } from "@visx/group";
import { ParentSize } from "@visx/responsive";
import { scaleLinear } from "@visx/scale";
import { AreaClosed, Line, LinePath } from "@visx/shape";
import { curveLinear } from "@visx/curve";

import type { EvalDict } from "../types";
import { chartTheme } from "./chartTheme";

interface RocCurveChartProps {
  evalDict: EvalDict;
}

export function RocCurveChart({ evalDict }: RocCurveChartProps) {
  return (
    <ParentSize>
      {({ width, height }) =>
        width < 10 ? null : (
          <RocCurveInner width={width} height={height} evalDict={evalDict} />
        )
      }
    </ParentSize>
  );
}

function RocCurveInner({
  width,
  height,
  evalDict,
}: RocCurveChartProps & { width: number; height: number }) {
  const { margin, axisStroke, gridStroke, tickLabel, axisLabel, colors } =
    chartTheme;

  const xScale = scaleLinear({
    domain: [0, 1],
    range: [margin.left, width - margin.right],
  });
  const yScale = scaleLinear({
    domain: [0, 1],
    range: [height - margin.bottom, margin.top],
  });

  const points = evalDict.fpr.map((x, i) => ({ x, y: evalDict.tpr[i] ?? 0 }));

  return (
    <svg width={width} height={height}>
      <LinearGradient
        id="roc-area-gradient"
        from={colors.primary}
        to={colors.primary}
        fromOpacity={0.2}
        toOpacity={0.02}
      />
      <GridRows
        scale={yScale}
        width={width - margin.left - margin.right}
        left={margin.left}
        stroke={gridStroke}
      />
      <GridColumns
        scale={xScale}
        height={height - margin.top - margin.bottom}
        top={margin.top}
        stroke={gridStroke}
      />
      <Line
        from={{ x: xScale(0), y: yScale(0) }}
        to={{ x: xScale(1), y: yScale(1) }}
        stroke={colors.reference}
        strokeDasharray="4,4"
        strokeWidth={1.5}
      />
      <AreaClosed
        data={points}
        x={(d) => xScale(d.x)}
        y={(d) => yScale(d.y)}
        yScale={yScale}
        fill="url(#roc-area-gradient)"
        curve={curveLinear}
      />
      <LinePath
        data={points}
        x={(d) => xScale(d.x)}
        y={(d) => yScale(d.y)}
        stroke={colors.primary}
        strokeWidth={2}
      />
      <AxisBottom
        top={height - margin.bottom}
        scale={xScale}
        numTicks={5}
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
      <text
        x={width / 2}
        y={height - 6}
        textAnchor="middle"
        {...axisLabel}
      >
        False Positive Rate
      </text>
      <text
        transform={`translate(12, ${height / 2}) rotate(-90)`}
        textAnchor="middle"
        {...axisLabel}
      >
        True Positive Rate
      </text>
      <Group left={width - margin.right - 110} top={margin.top + 8}>
        <rect width={100} height={22} rx={4} fill="white" stroke={gridStroke} />
        <text x={8} y={15} fontSize={11} fill="#333">
          AUC = {evalDict.auc.toFixed(3)}
        </text>
      </Group>
    </svg>
  );
}
