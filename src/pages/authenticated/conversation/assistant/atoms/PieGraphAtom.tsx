import { Group } from "@visx/group";
import { LegendOrdinal, LegendItem, LegendLabel } from "@visx/legend";
import { scaleOrdinal } from "@visx/scale";
import { Pie } from "@visx/shape";
import React, { useState } from "react";

import Graph from "./Graph";
import useEntryDataHandling from "./useEntryDataHandling";
import TableData from "../../../../../components/charts/TableData";
import useWindowSize from "../../../../../hooks/useWindowSize";
import { formatCategories } from "../../../../../lib/categories";
import formatMetric from "../../../../../lib/formatMetric";
import { uppercaseFirstLetter } from "../../../../../lib/valueFormatters";
import { PieGraph } from "../../../../../models/HistoryItem/Graph";

const legendGlyphSize = 15;

type PieGraphAtomProps = {
  historyIndex?: string;
} & PieGraph;

interface Datum {
  name: string;
  key: string;
  total: number;
  overindex: number;
  percentage: number;
  value: number;
}

const PieGraphAtom: React.FC<PieGraphAtomProps> = ({
  data,
  metric,
  spaceOptimized,
  title,
  description,
  field,
  historyIndex,
}) => {
  const shouldFormatLabels = !(field === "domain" || field === "url");
  const tableHeaders = [
    {
      label: "Name",
      key: "name" as const,
      format: (value: string) =>
        shouldFormatLabels
          ? value.split("/").map(formatCategories).join(" > ")
          : value,
    },
    {
      label: "Total",
      key: "total" as const,
      format: (value: number) => formatMetric(value, "total"),
    },
    {
      label: "Index",
      key: "overindex" as const,
      format: (value: number) => formatMetric(value, "overindex"),
    },
    {
      label: "Percentage",
      key: "percentage" as const,
      format: (value: number) => formatMetric(value, "percentage"),
    },
  ];

  const {
    dataIterator,
    fullEntryData,
    selectedKeys,
    onClearFilters,
    onSelectKeys,
    onChangeMetric,
    onDownloadCSV,
    onChangeTitle,
    onChangeDescription,
    isPending,
    isGraphDataLoading,
  } = useEntryDataHandling<PieGraph, Datum>({
    data,
    historyIndex: historyIndex as string,
    getIterableData: (data) => {
      if (!data) return [];
      if (typeof data === "string") return [];

      return Object.entries(data)
        .map(([name, value]) => ({
          name: name,
          overindex: value.overindex,
          total: value.total,
          percentage: value.percentage,
          value: value[metric],
          key: name,
        }))
        .filter((d) => !(d.name.length === 0 || isNaN(d.value)));
    },
    csvHeaders: tableHeaders,
  });
  const [showTable, setShowTable] = useState(false);

  const window = useWindowSize();
  const isSm = window.width < 640;

  const chartData = dataIterator
    .sort((a, b) => b[metric] - a[metric])
    .slice(0, spaceOptimized ? undefined : 10);

  const colorScale = scaleOrdinal({
    domain: chartData.map((d) => d.name),
    range: [
      "#01BEC3",
      "#E4BB4F",
      "#2F82C4",
      "#885ACE",
      "#CE4789",
      "#4983B8",
      "#EFA298",
      "#67B86B",
      "#C780B3",
      "#C46A6A",
    ],
  });

  return (
    <Graph isLoading={isPending}>
      <Graph.Header
        title={title || `${field} Distribution`}
        description={description || ""}
        onChangeTitle={onChangeTitle}
        onChangeDescription={onChangeDescription}
      />
      <Graph.Actions className="justify-end">
        <Graph.CapturePNG />
        <Graph.DownloadCSV onClick={onDownloadCSV} />
        {spaceOptimized && <Graph.ClearFilters onClick={onClearFilters} />}
        {!showTable && (
          <Graph.SelectMetric
            metric={metric}
            metrics={["total", "percentage"]}
            onChange={onChangeMetric}
          />
        )}
        <Graph.ToggleTable
          show={showTable}
          onToggle={() => setShowTable(!showTable)}
        />
      </Graph.Actions>
      <Graph.Content>
        {({ width }) => {
          if (showTable) {
            return (
              <TableData
                width={width}
                height={400}
                isLoading={isGraphDataLoading}
                data={
                  spaceOptimized && fullEntryData.length > 0
                    ? fullEntryData
                    : dataIterator
                }
                headers={tableHeaders}
                selectedKeys={spaceOptimized ? selectedKeys : []}
                onSelectKeys={onSelectKeys}
              />
            );
          }

          const height = isSm ? width : 400;
          const radius = Math.min(width / 2, height) / (isSm ? 1 : 2);

          return (
            <div className="grid grid-cols-2 gap-2 max-sm:grid-cols-1 max-sm:place-items-center max-sm:pb-8">
              <div>
                <svg width={width} height={height}>
                  <Group top={height / 2} left={width / (isSm ? 2 : 4)}>
                    <Pie<Datum>
                      data={chartData.slice(0, 10)}
                      pieValue={(data) => data.value}
                      outerRadius={radius * 0.8}
                      padAngle={0.01}
                    >
                      {(pie) => {
                        return pie.arcs.map((arc, index) => {
                          const { name } = arc.data;
                          const arcPath = pie.path(arc);
                          const arcFill = colorScale(name);

                          return (
                            <g key={`arc-${name.toLowerCase()}-${index}`}>
                              <path d={arcPath || undefined} fill={arcFill} />
                            </g>
                          );
                        });
                      }}
                    </Pie>
                  </Group>
                </svg>
              </div>
              <div className="grid items-center">
                <LegendOrdinal scale={colorScale}>
                  {(labels) => (
                    <div className="flex flex-col gap-1 max-md:justify-self-start">
                      {labels.map((label, i) => (
                        <LegendItem
                          key={`legend-quantile-${i}`}
                          margin="0 5px"
                          className=""
                        >
                          <svg width={legendGlyphSize} height={legendGlyphSize}>
                            <circle
                              r={legendGlyphSize / 2}
                              cx={legendGlyphSize / 2}
                              cy={legendGlyphSize / 2}
                              fill={label.value}
                            />
                          </svg>
                          <LegendLabel align="left" margin="0 0 0 4px">
                            {formatCategories(uppercaseFirstLetter(label.text))}{" "}
                            ({formatMetric(dataIterator[i].value, metric)})
                          </LegendLabel>
                        </LegendItem>
                      ))}
                    </div>
                  )}
                </LegendOrdinal>
              </div>
            </div>
          );
        }}
      </Graph.Content>
    </Graph>
  );
};

export default PieGraphAtom;
