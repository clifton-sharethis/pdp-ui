import { AxisBottom, AxisLeft } from "@visx/axis";
import { curveMonotoneX } from "@visx/curve";
import { GridRows } from "@visx/grid";
import { Group } from "@visx/group";
import { scaleTime, scaleLinear } from "@visx/scale";
import { LinePath } from "@visx/shape";
import { withTooltip, TooltipWithBounds, defaultStyles } from "@visx/tooltip";
import { timeDay, timeMonth } from "d3-time";

import { GRAPH_TYPES } from "../../lib/pptx-export/types";
import {
  formatHumanReadableNumber,
  formatValue,
} from "../../lib/valueFormatters";

const margin = { top: 20, bottom: 50, left: 10, right: 30 };

interface LineChartProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Array<{ [key: string]: any }>;
  lines: Array<{ dataKey: string; color?: string }>;
  xAxis: { dataKey: string; format?: string; interval?: string };
  width: number;
  height: number;
}

let tooltipTimeout: number;

const LineChart = withTooltip<LineChartProps, { value: string; index: number }>(
  ({
    data,
    lines,
    xAxis,
    showTooltip,
    hideTooltip,
    tooltipOpen,
    tooltipLeft,
    tooltipTop,
    tooltipData,
    width,
    height,
  }) => {
    const minimalY = Math.min(
      ...lines.flatMap((line) => data.map((d) => d[line.dataKey]))
    );
    const maximumY = Math.max(
      ...lines.flatMap((line) => data.map((d) => d[line.dataKey]))
    );

    const yScale = scaleLinear({
      range: [height - margin.bottom, margin.top],
      domain: [0, maximumY + (maximumY - minimalY) * 0.1],
      nice: true,
    });

    const maxLengthFormattedY = Math.max(
      ...yScale
        .domain()
        .map((d) => formatHumanReadableNumber(d))
        .map((d) => d.length)
    );

    const yAxisLabelWidth = maxLengthFormattedY * 12 + 28;

    const minDate = new Date(
      Math.min(...data.map((d) => new Date(d[xAxis.dataKey]).getTime()))
    );

    const maxDate = new Date(
      Math.max(...data.map((d) => new Date(d[xAxis.dataKey]).getTime()))
    );

    const xScale = scaleTime({
      range: [yAxisLabelWidth + margin.left, width - margin.right],
      domain: [minDate, maxDate],
    });

    const maxTicks = Math.floor((width - margin.left - margin.right) / 30);

    const getTimeRange = () => {
      if (xAxis.interval === "daily") {
        const offset = timeDay.offset(maxDate, 1);
        const range = timeDay.range(minDate, offset, 2);
        if (range.length > maxTicks) {
          return range.filter((_, index) => index % 2 === 0);
        }

        return range;
      }

      if (xAxis.interval === "weekly") {
        const offset = timeDay.offset(maxDate, 7);
        const range = timeDay.range(minDate, offset, 7);

        // Make sure there's a tick for the last date if not already present
        if (range[range.length - 1].getTime() !== maxDate.getTime()) {
          range.push(maxDate);
        }

        if (range.length > maxTicks) {
          return range.filter((_, index) => index % 7 === 0);
        }

        return range;
      }

      if (xAxis.interval === "monthly") {
        const offset = timeMonth.offset(maxDate, 1);
        const range = timeMonth.range(minDate, offset, 1);
        if (range.length > maxTicks) {
          return range.filter((_, index) => index % 2 === 0);
        }

        return range;
      }
    };

    const ticks = xAxis.interval ? getTimeRange() : undefined;

    return (
      <div data-graph-type={GRAPH_TYPES.LINE} data-graph-y-title="Count">
        <svg width={width} height={height}>
          <GridRows
            scale={yScale}
            width={width - yAxisLabelWidth - margin.right - margin.left}
            left={yAxisLabelWidth + margin.left}
            stroke="#e1e1e1"
          />
          {(!data || data.length === 0) && (
            <text x="50%" y="50%" textAnchor="middle" fontSize={12} fill="#666">
              No data
            </text>
          )}
          <AxisBottom
            top={height - margin.bottom}
            scale={xScale}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            tickFormat={(value) => formatValue(value as any, xAxis.format)}
            stroke="#a1a1a1"
            tickStroke="#a1a1a1"
            tickValues={ticks}
            tickLabelProps={() => ({
              fill: "#666",
              fontSize: 11,
              angle: -45,
              dy: "1em",
              textAnchor: "middle",
            })}
          />
          <text
            transform={`translate(${16}, 150) rotate(-90)`}
            fill="#666"
            fontSize={11}
            fontWeight="bold"
            textAnchor="middle"
          >
            Count
          </text>

          <AxisLeft
            scale={yScale}
            left={yAxisLabelWidth + margin.left}
            tickFormat={(val) => formatHumanReadableNumber(val as number)}
            stroke="#a1a1a1"
            tickStroke="#a1a1a1"
            tickLabelProps={() => ({
              fill: "#666",
              fontSize: 11,
              textAnchor: "end",
              dx: "-0.25em",
              dy: "0.25em",
            })}
          />
          {lines.map((line, index) => (
            <LinePath
              key={`line-${index}`}
              data={data}
              x={(d) => xScale(new Date(d[xAxis.dataKey]))}
              y={(d) => yScale(d[line.dataKey])}
              stroke={line.color || "#6305E0"}
              strokeWidth={2}
              curve={curveMonotoneX}
            />
          ))}

          {data.map((d, index) => {
            const xValue = new Date(d[xAxis.dataKey]);
            const yValue = d[lines[0].dataKey];
            const x = xScale(xValue);
            const y = yScale(yValue);

            return (
              <Group
                key={`gliphs-${index}`}
                data-graph-value={yValue}
                data-graph-label={xValue}
                data-graph-label-type="date"
              >
                <circle
                  cx={x}
                  cy={y}
                  r={index === tooltipData?.index ? 6 : 4}
                  fill="#6305E0"
                  className="transition-all"
                />
                <rect
                  key={`rect-${index}`}
                  x={x - 12}
                  y={0}
                  width={width / data.length}
                  height="100%"
                  fill={"transparent"}
                  onMouseLeave={() => {
                    tooltipTimeout = window.setTimeout(() => {
                      hideTooltip();
                    }, 300);
                  }}
                  onMouseMove={() => {
                    if (tooltipTimeout) clearTimeout(tooltipTimeout);
                    showTooltip({
                      tooltipData: {
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        value: `${formatValue(d.date as any, xAxis.format)}: ${formatValue(d.events, "number")}`,
                        index,
                      },
                      tooltipTop: y,
                      tooltipLeft: x,
                    });
                  }}
                />
              </Group>
            );
          })}
        </svg>
        {tooltipOpen && tooltipData ? (
          <>
            <TooltipWithBounds
              // Forces bound to rerender properly
              key={Math.random()}
              top={tooltipTop}
              left={tooltipLeft}
              style={{
                ...defaultStyles,
                backgroundColor: "rgba(0, 0, 0, 0.9)",
                color: "white",
              }}
            >
              {tooltipData.value}
            </TooltipWithBounds>
            <div
              className="bg-neutral-300"
              style={{
                position: "absolute",
                top: 0 + margin.top,
                left: tooltipLeft,
                width: "1px",
                transform: "translateX(-50%)",
                height: height - margin.bottom - margin.top,
              }}
            />
          </>
        ) : null}
      </div>
    );
  }
);

export default LineChart;
