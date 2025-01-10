import { AxisBottom, AxisLeft } from "@visx/axis";
import { GridRows } from "@visx/grid";
import { Group } from "@visx/group";
import { ParentSize } from "@visx/responsive";
import { scaleBand, scaleLinear } from "@visx/scale";
import { Bar } from "@visx/shape";
import React, { useMemo } from "react";

import { formatHumanReadableNumber } from "../../lib/valueFormatters";


const margin = { top: 20, bottom: 50, left: 70, right: 20 };

interface BarChartComponentProps {
  data: {
    [x: string]: {
      percentage?: number;
      value: number;
    };
  };
  labelMapping?: {
    [x: string]: string;
  };
  order?: string[];
}

const BarChartComponent: React.FC<BarChartComponentProps> = ({
  data,
  labelMapping,
  order,
}) => {
  const normalizedData = useMemo(() => {
    return Object.entries(data)
      .map(([key, value]) => ({
        label: labelMapping?.[key] || key,
        value: value.value,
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
  }, [data, labelMapping, order]);

  return (
    <ParentSize>
      {({ width }) => {
        const yScale = scaleLinear({
          range: [300 - margin.bottom, margin.top],
          round: true,
          domain: [0, Math.max(...normalizedData.map((d) => d.value)) * 1.1],
        });

        const maxLengthFormattedY = Math.max(
          ...yScale
            .domain()
            .map((d) => formatHumanReadableNumber(d))
            .map((d) => d.length)
        );

        const yAxisLabelWidth = maxLengthFormattedY * 12 + 11;

        const xScale = scaleBand({
          range: [yAxisLabelWidth, width - margin.right],
          round: true,
          domain: normalizedData.map((d) => d.label),
          padding: 0.4,
        });

        const splitLabel = (label: string) => {
          return width < 550 ? label.split(" ") : [label];
        };

        return (
          <svg width={width} height={300}>
            <GridRows
              scale={yScale}
              width={width - yAxisLabelWidth - margin.right}
              left={yAxisLabelWidth}
              stroke="#e1e1e1"
            />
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
              {normalizedData.map((d) => (
                <Bar
                  key={d.label}
                  x={xScale(d.label)}
                  y={yScale(d.value)}
                  height={yScale(0) - yScale(d.value) + 8}
                  width={xScale.bandwidth()}
                  fill="#6305E0"
                  className="rounded-t-full"
                  clipPath="inset(0px 0px 8px 0px)"
                  rx={8}
                />
              ))}
            </Group>
            <AxisBottom
              top={300 - margin.bottom}
              scale={xScale}
              stroke="#A1A1A1"
              tickStroke="#A1A1A1"
              tickComponent={({ x, y, formattedValue }) => (
                <text
                  x={x}
                  y={y}
                  dy={"0.25em"}
                  textAnchor="middle"
                  width={xScale.bandwidth()}
                >
                  {splitLabel(formattedValue || "").map(
                    (line: string, index: number) => (
                      <tspan
                        x={x}
                        dy={index === 0 ? "0.25em" : "1em"}
                        className="text-small"
                        fill="#666"
                        key={index}
                      >
                        {line}
                      </tspan>
                    )
                  )}
                </text>
              )}
            />
            <AxisLeft
              left={yAxisLabelWidth}
              scale={yScale}
              stroke="#A1A1A1"
              tickStroke="#A1A1A1"
              tickFormat={(value) => formatHumanReadableNumber(value as number)}
              tickLabelProps={() => ({
                fill: "#666",
                fontSize: 11,
                textAnchor: "end",
                dx: "-0.25em",
                dy: "0.25em",
              })}
            />
            <text
              transform={`translate(${11}, 150) rotate(-90)`}
              fill="#666"
              fontSize={11}
              fontWeight="bold"
              textAnchor="middle"
            >
              Count
            </text>
          </svg>
        );
      }}
    </ParentSize>
  );
};

export default BarChartComponent;
