import { AxisBottom, AxisLeft } from "@visx/axis";
import { GridRows, GridColumns } from "@visx/grid";
import { Group } from "@visx/group";
import { ParentSize } from "@visx/responsive";
import { scaleBand, scaleLinear } from "@visx/scale";
import { Bar } from "@visx/shape";
import { withTooltip, TooltipWithBounds, defaultStyles } from "@visx/tooltip";
import { ScaleBand, ScaleLinear } from "d3-scale";
import defaultsDeep from "lodash.defaultsdeep";
import { Loader2 } from "lucide-react";
import { useMemo } from "react";

import { getTextWidth } from "@/lib/chartUtils";
import formatMetric from "@/lib/formatMetric";
import { GRAPH_TYPES } from "@/lib/pptx-export/types";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";

const verticalMarginDefault = { top: 20, bottom: 80, left: 70, right: 20 };
const horizontalMarginDefault = { top: 20, bottom: 50, left: 100, right: 20 };

const ROTATED_LABEL_OFFSET = 50;

interface BarChartComponentProps {
  data: {
    [x: string]: {
      percentage?: number;
      value: number;
      overindex?: number;
    };
  };
  labelMapping?: {
    [x: string]: string;
  };
  order?: string[];
  metric?: "percentage" | "total" | "overindex";
  xAxisLabel?: string;
  horizontal?: boolean;
  margin?: {
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
  };
}

interface TooltipData {
  label: string;
  percentage: number;
  value: number;
  overindex?: number;
}

const BarChartComponent = withTooltip<BarChartComponentProps, TooltipData>(
  ({
    data,
    labelMapping,
    order,
    metric = "percentage",
    xAxisLabel,
    horizontal = false,
    showTooltip,
    hideTooltip,
    tooltipOpen,
    tooltipLeft,
    tooltipTop,
    tooltipData,
    margin: marginOverride, //TODO: not working for verical
  }) => {
    const normalizedData = useMemo(() => {
      return Object.entries(data)
        .map(([key, value]) => ({
          label: labelMapping?.[key] || key,
          value:
            metric === "percentage"
              ? value.percentage || 0
              : metric === "overindex"
                ? value.overindex || 0
                : value.value,
          originalLabel: key,
        }))
        .sort((a, b) => {
          if (order) {
            return (
              order.indexOf(a.originalLabel) - order.indexOf(b.originalLabel)
            );
          }
          return 0;
        });
    }, [data, labelMapping, order, metric]);

    return (
      <ParentSize>
        {({ width, height }) => {
          if (width === 0) {
            return (
              <div className="w-full h-full grid place-items-center min-h-[300px]">
                <Loader2 size={24} className="animate-spin text-royal" />
              </div>
            );
          }
          // Calculate dynamic bottom margin for vertical charts based on longest label
          let dynamicMargin = horizontal
            ? horizontalMarginDefault
            : verticalMarginDefault;

          if (!horizontal) {
            const maxLabelWidth = Math.max(
              ...normalizedData.map((d) =>
                getTextWidth(d.label, "11px Poppins")
              )
            );
            // When rotated 45 degrees, the label height = sin(45°) * labelWidth
            // sin(45°) ≈ 0.707, then add configurable offset for tick marks and padding
            const requiredHeight =
              Math.ceil(maxLabelWidth * 0.707) + ROTATED_LABEL_OFFSET;
            dynamicMargin = {
              ...verticalMarginDefault,
              bottom: Math.max(requiredHeight, verticalMarginDefault.bottom),
            };
          }

          const margin = horizontal
            ? defaultsDeep(marginOverride, horizontalMarginDefault)
            : defaultsDeep(marginOverride, dynamicMargin);
          const chartHeight = Math.max(height || 300, 300);

          let xScale: ScaleLinear<number, number> | ScaleBand<string>;
          let yScale: ScaleLinear<number, number> | ScaleBand<string>;
          let yAxisLabelWidth: number;

          if (horizontal) {
            xScale = scaleLinear({
              range: [margin.left, width - margin.right],
              round: true,
              domain: [
                0,
                Math.max(...normalizedData.map((d) => d.value)) * 1.1,
              ],
            });

            yScale = scaleBand({
              range: [chartHeight - margin.bottom, margin.top],
              round: true,
              domain: normalizedData.map((d) => d.label),
              padding: 0.4,
            });

            yAxisLabelWidth = margin.left;
          } else {
            const valueScale = scaleLinear({
              range: [chartHeight - margin.bottom, margin.top],
              round: true,
              domain: [
                0,
                Math.max(...normalizedData.map((d) => d.value)) * 1.1,
              ],
            });

            const maxLengthFormattedY = Math.max(
              ...valueScale
                .domain()
                .map((d) =>
                  metric === "percentage"
                    ? `${Math.round(d)}%`
                    : formatHumanReadableNumber(d)
                )
                .map((d) => d.length)
            );

            yAxisLabelWidth = Math.max(80, maxLengthFormattedY * 12 + 11);

            yScale = valueScale;
            xScale = scaleBand({
              range: [yAxisLabelWidth, width - margin.right],
              round: true,
              domain: normalizedData.map((d) => d.label),
              padding: 0.4,
            });
          }

          return (
            <div
              className="w-full h-full"
              data-graph-type={GRAPH_TYPES.BAR_VERTICAL}
              data-graph-x-title={
                metric === "percentage"
                  ? "Percentage"
                  : metric === "overindex"
                    ? "Index"
                    : "Total"
              }
            >
              {normalizedData.map((d) => (
                <span
                  key={d.label}
                  data-graph-label={d.label}
                  data-graph-value={d.value}
                  hidden
                />
              ))}
              <svg width={width} height={chartHeight} className="w-full h-full">
                <defs>
                  <linearGradient
                    id="horizontalBarGradient"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor="#270041" />
                    <stop offset="100%" stopColor="#5F009F" />
                  </linearGradient>
                  <linearGradient
                    id="verticalBarGradient"
                    x1="0%"
                    y1="100%"
                    x2="0%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor="#270041" />
                    <stop offset="100%" stopColor="#5F009F" />
                  </linearGradient>
                </defs>
                {horizontal ? (
                  <GridColumns
                    scale={xScale}
                    height={chartHeight - margin.top - margin.bottom}
                    top={margin.top}
                    stroke="#e1e1e1"
                  />
                ) : (
                  <GridRows
                    scale={yScale}
                    width={width - yAxisLabelWidth - margin.right}
                    left={yAxisLabelWidth}
                    stroke="#e1e1e1"
                  />
                )}
                <Group>
                  {(!data || Object.keys(data).length === 0) && (
                    <text
                      x="50%"
                      y="50%"
                      textAnchor="middle"
                      fontSize={12}
                      fill="#666"
                    >
                      No data
                    </text>
                  )}
                  {normalizedData.map((d) => {
                    const originalData = data[d.originalLabel];

                    if (horizontal) {
                      const barY = (yScale as ScaleBand<string>)(d.label) || 0;
                      const barHeight = (
                        yScale as ScaleBand<string>
                      ).bandwidth();
                      const barWidth = Math.max(
                        ((xScale as ScaleLinear<number, number>)(d.value) ||
                          0) - margin.left,
                        1
                      );

                      return (
                        <Bar
                          key={d.label}
                          x={margin.left}
                          y={barY}
                          width={barWidth}
                          height={barHeight}
                          fill="url(#horizontalBarGradient)"
                          className="cursor-pointer"
                          rx={4}
                          onMouseOver={() => {
                            const tooltipLeft = margin.left + barWidth;
                            const tooltipTop = barY + barHeight / 2;
                            showTooltip({
                              tooltipData: {
                                label: d.label,
                                percentage: originalData?.percentage || 0,
                                value: originalData?.value || 0,
                                overindex: originalData?.overindex,
                              },
                              tooltipTop,
                              tooltipLeft,
                            });
                          }}
                          onMouseLeave={() => {
                            hideTooltip();
                          }}
                        />
                      );
                    } else {
                      return (
                        <Bar
                          key={d.label}
                          x={(xScale as ScaleBand<string>)(d.label)}
                          y={(yScale as ScaleLinear<number, number>)(d.value)}
                          height={
                            (yScale as ScaleLinear<number, number>)(0) -
                            (yScale as ScaleLinear<number, number>)(d.value) +
                            8
                          }
                          width={(xScale as ScaleBand<string>).bandwidth()}
                          fill="url(#verticalBarGradient)"
                          className="rounded-t-full cursor-pointer"
                          clipPath="inset(0px 0px 8px 0px)"
                          rx={8}
                          onMouseOver={() => {
                            const tooltipLeft =
                              ((xScale as ScaleBand<string>)(d.label) || 0) +
                              (xScale as ScaleBand<string>).bandwidth() / 2;
                            const tooltipTop = (
                              yScale as ScaleLinear<number, number>
                            )(d.value);
                            showTooltip({
                              tooltipData: {
                                label: d.label,
                                percentage: originalData?.percentage || 0,
                                value: originalData?.value || 0,
                                overindex: originalData?.overindex,
                              },
                              tooltipTop,
                              tooltipLeft,
                            });
                          }}
                          onMouseLeave={() => {
                            hideTooltip();
                          }}
                        />
                      );
                    }
                  })}
                </Group>

                {horizontal ? (
                  <>
                    <AxisBottom
                      top={chartHeight - margin.bottom}
                      scale={xScale}
                      stroke="#A1A1A1"
                      tickStroke="#A1A1A1"
                      tickFormat={(value) =>
                        formatMetric(
                          value as number,
                          metric === "percentage"
                            ? "percentage"
                            : metric === "overindex"
                              ? "overindex"
                              : "total"
                        )
                      }
                      tickLabelProps={() => ({
                        fill: "#666",
                        fontSize: 11,
                        textAnchor: "middle",
                        dy: "0.25em",
                      })}
                    />
                    <AxisLeft
                      left={margin.left}
                      scale={yScale}
                      stroke="#A1A1A1"
                      tickStroke="#A1A1A1"
                      tickFormat={(value) => value as string}
                      tickLabelProps={() => ({
                        fill: "#666",
                        fontSize: 11,
                        textAnchor: "end",
                        dx: "-0.25em",
                        dy: "0.25em",
                      })}
                    />
                    {xAxisLabel && (
                      <text
                        transform={`translate(${11}, ${chartHeight / 2}) rotate(-90)`}
                        fill="#666"
                        fontSize={11}
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        {xAxisLabel}
                      </text>
                    )}
                    <text
                      x={width / 2}
                      y={chartHeight - 5}
                      fill="#666"
                      fontSize={11}
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {metric === "percentage" ? "Percentage %" : metric === "overindex" ? "Overindex" : "Total"}
                    </text>
                  </>
                ) : (
                  <>
                    <AxisBottom
                      top={chartHeight - margin.bottom}
                      scale={xScale}
                      stroke="#A1A1A1"
                      tickStroke="#A1A1A1"
                      tickComponent={({ x, y, formattedValue }) => (
                        <text
                          x={x}
                          y={y}
                          transform={`rotate(-45 ${x} ${y})`}
                          dy={"0.25em"}
                          dx={"-0.5em"}
                          textAnchor="end"
                          fill="#666"
                          fontSize={11}
                        >
                          {formattedValue}
                        </text>
                      )}
                    />
                    <AxisLeft
                      left={yAxisLabelWidth}
                      scale={yScale}
                      stroke="#A1A1A1"
                      tickStroke="#A1A1A1"
                      tickFormat={(value) =>
                        formatMetric(
                          value as number,
                          metric === "percentage"
                            ? "percentage"
                            : metric === "overindex"
                              ? "overindex"
                              : "total"
                        )
                      }
                      tickLabelProps={() => ({
                        fill: "#666",
                        fontSize: 11,
                        textAnchor: "end",
                        dx: "-0.25em",
                        dy: "0.25em",
                      })}
                    />
                    <text
                      transform={`translate(${11}, ${chartHeight / 2}) rotate(-90)`}
                      fill="#666"
                      fontSize={11}
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {metric === "percentage" ? "Percentage %" : metric === "overindex" ? "Overindex" : "Total"}
                    </text>
                    {xAxisLabel && (
                      <text
                        x={width / 2}
                        y={chartHeight - 5}
                        fill="#666"
                        fontSize={11}
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        {xAxisLabel}
                      </text>
                    )}
                  </>
                )}
              </svg>

              {tooltipOpen && tooltipData && (
                <TooltipWithBounds
                  key={Math.random()}
                  top={tooltipTop}
                  left={tooltipLeft}
                  style={{
                    ...defaultStyles,
                    backgroundColor: "rgba(0, 0, 0, 0.9)",
                    color: "white",
                    padding: "8px 12px",
                    borderRadius: "4px",
                    fontSize: "12px",
                  }}
                >
                  <div>
                    <strong>{tooltipData.label}</strong>
                  </div>
                  <div>
                    Total: {formatMetric(tooltipData.value, "total")}
                  </div>
                  <div>
                    Percentage: {formatMetric(tooltipData.percentage, "percentage")}
                  </div>
                  {tooltipData.overindex !== undefined && (
                    <div>
                      Overindex: {formatMetric(tooltipData.overindex, "overindex")}
                    </div>
                  )}
                </TooltipWithBounds>
              )}
            </div>
          );
        }}
      </ParentSize>
    );
  }
);

export default BarChartComponent;
