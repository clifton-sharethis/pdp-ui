import { AxisBottom } from "@visx/axis";
import { GridColumns } from "@visx/grid";
import { Group } from "@visx/group";
import { scaleBand, scaleLinear } from "@visx/scale";
import { withTooltip, defaultStyles, Tooltip } from "@visx/tooltip";
import { WithTooltipProvidedProps } from "@visx/tooltip/lib/enhancers/withTooltip";
import React from "react";

import { formatCategories } from "../../lib/categories";
import formatMetric from "../../lib/formatMetric";
import { GRAPH_TYPES } from "../../lib/pptx-export/types";
import { uppercaseFirstLetter } from "../../lib/valueFormatters";

export interface Datum {
  name: string;
  total: number;
  overindex: number;
  percentage: number;
  backgroundColor?: string;
  key: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export type HorizontalBarChartProps = {
  width: number;
  height: number;
  labelFormatter?: (
    datum: Datum,
    options: {
      x: number;
      y: number;
      dy: string;
      fill: string;
      className: string;
    }
  ) => React.ReactNode;
  data: Datum[];
  shouldFormatLabels?: boolean;
  metric: "total" | "overindex" | "percentage";
};

const margin = { top: 0, left: 20, right: 20, bottom: 30 };

export const HorizontalBarChart = withTooltip<HorizontalBarChartProps, Datum>(
  ({
    width,
    height,
    data,
    metric,
    shouldFormatLabels = true,
    labelFormatter,
    tooltipOpen,
    tooltipLeft,
    tooltipTop,
    tooltipData,
    hideTooltip,
    showTooltip,
  }: HorizontalBarChartProps & WithTooltipProvidedProps<Datum>) => {
    const chartData = data.sort((a, b) => a[metric] - b[metric]);

    const totals = chartData.map((d) => d[metric]);

    // Scales
    const yScale = scaleBand<string>({
      domain: chartData.map((d) => d.name),
      padding: 0.5,
    });

    const xScale = scaleLinear<number>({
      domain: [0, Math.max(...totals) * 1.1],
      nice: true,
    });

    const xMax = width - margin.left - margin.right;
    const yMax = height - margin.top - margin.bottom;

    xScale.rangeRound([0, xMax]);
    yScale.rangeRound([yMax, 0]);

    return width < 10 ? null : (
      <div
        data-graph-type={GRAPH_TYPES.BAR_HORIZONTAL}
        data-graph-x-title={uppercaseFirstLetter(
          metric === "overindex" ? "index" : metric
        )}
      >
        <svg width={width} height={height}>
          <GridColumns
            scale={xScale}
            left={margin.left}
            top={margin.top + 8}
            height={yMax - margin.bottom}
            stroke="#e1e1e1"
          />
          {chartData.length === 0 && (
            <text x="50%" y="50%" textAnchor="middle" fontSize={12} fill="#666">
              No data
            </text>
          )}
          <Group top={margin.top} left={margin.left}>
            {chartData.map((datum) => (
              <Group
                key={datum.name}
                data-graph-label={
                  shouldFormatLabels ? formatCategories(datum.name) : datum.name
                }
                data-graph-value={datum[metric]}
                data-graph-group={datum.group}
                data-graph-color={datum.backgroundColor}
                data-testid="horizontal-bar-chart-group"
                className="group"
                onMouseLeave={() => {
                  hideTooltip();
                }}
                onMouseOver={() => {
                  const top = yScale(datum.name)! + yScale.bandwidth();
                  const left = xMax / 2;
                  showTooltip({
                    tooltipData: datum,
                    tooltipTop: top,
                    tooltipLeft: left,
                  });
                }}
              >
                <rect
                  x={-6}
                  rx={6}
                  y={yScale(datum.name)! - 16}
                  width={xMax}
                  height={yScale.bandwidth() + 20}
                  fill="#ccc"
                  className="opacity-0 group-hover:opacity-20"
                />

                <text
                  x={xScale(datum[metric]) + 10}
                  y={yScale(datum.name)! + yScale.bandwidth() / 2 + 8}
                  fontSize={11}
                  fill="#666"
                  dy={"-0.3em"}
                  className="text-small"
                >
                  {formatMetric(datum[metric], metric)}
                </text>

                <rect
                  x={0}
                  y={yScale(datum.name)!}
                  width={Math.max(xScale(datum[metric]), 1)}
                  height={yScale.bandwidth()}
                  fill={datum.backgroundColor || "currentColor"}
                  className="text-royal-light relative z-10"
                  rx={4}
                />
                {labelFormatter !== undefined ? (
                  labelFormatter(datum, {
                    x: 0,
                    y: yScale(datum.name)! + 2,
                    dy: "-0.5em",
                    fill: "#555",
                    className: "text-small font-medium",
                  })
                ) : (
                  <text
                    x={0}
                    y={yScale(datum.name)! + 2}
                    fill="#555"
                    dy={"-0.5em"}
                    className="text-small font-medium"
                  >
                    {shouldFormatLabels
                      ? formatCategories(datum.name)
                      : datum.name}
                  </text>
                )}
              </Group>
            ))}

            <AxisBottom
              top={yMax - 20}
              scale={xScale}
              stroke="#a1a1a1"
              tickStroke="#a1a1a1"
              tickLabelProps={() => ({
                fill: "#666",
                fontSize: 11,
                textAnchor: "middle",
                dy: "0.25em",
              })}
              tickFormat={(value) => formatMetric(value as number, metric)}
            />
            <text
              x={width / 2}
              y={yMax + margin.bottom - 12}
              fill="#666"
              fontSize={11}
              fontWeight="bold"
              textAnchor="middle"
            >
              {uppercaseFirstLetter(metric === "overindex" ? "index" : metric)}
            </text>
          </Group>
        </svg>
        {tooltipOpen && tooltipData && (
          <Tooltip
            key={Math.random()}
            top={tooltipTop}
            left={tooltipLeft}
            style={{
              ...defaultStyles,
              backgroundColor: "rgba(0, 0, 0, 0.9)",
              color: "white",
            }}
            className="transform -translate-x-1/2"
            data-testid="horizontal-bar-chart-tooltip"
          >
            <div className="text-pink-200 mb-1">
              <strong>
                {shouldFormatLabels
                  ? formatCategories(tooltipData.name, true)
                  : tooltipData.name}
              </strong>
            </div>
            <div>{formatMetric(tooltipData[metric], metric)}</div>
          </Tooltip>
        )}
      </div>
    );
  }
);
