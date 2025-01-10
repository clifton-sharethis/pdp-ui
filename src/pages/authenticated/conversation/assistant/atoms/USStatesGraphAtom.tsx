import { AlbersUsa } from "@visx/geo";
import { ParentSize } from "@visx/responsive";
import { geoCentroid } from "d3-geo";
import { scaleQuantize } from "d3-scale";
import React, { useState } from "react";
import * as topojson from "topojson-client";

import Graph from "./Graph";
import useEntryDataHandling from "./useEntryDataHandling";
import TableData from "../../../../../components/charts/TableData";
import TopDataInfoPanel, {
  TopDataInfoPanelItem,
} from "../../../../../components/TopDataInfoPanel";
import useWindowSize from "../../../../../hooks/useWindowSize";
import formatMetric from "../../../../../lib/formatMetric";
import stateAbbrs from "../../../../../lib/us-abbr.json";
import topology from "../../../../../lib/usa-topo.json";
import { SubISOGraph } from "../../../../../models/HistoryItem/Graph";
import { getMetricName } from "../../../../../models/USStatesData";

export const background = "#EBF4F3";

// TODO: Make this component better
export type GeoAlbersUsaProps = {
  width: number;
  height: number;
  fullSize?: boolean;
};

interface FeatureShape {
  type: "Feature";
  id: string;
  geometry: { coordinates: [number, number][][]; type: "Polygon" };
  properties: { name: string };
}

// @ts-expect-error The topology is not typed
const { features: unitedStates } = topojson.feature(
  // @ts-expect-error The topology is not typed
  topology,
  topology.objects.states
) as {
  type: "FeatureCollection";
  features: FeatureShape[];
};

const colors: string[] = [
  "#C0B4E1",
  "#B4A5DC",
  "#9C88D0",
  "#846BC4",
  "#6B4DB9",
  "#593F9F",
  "#493382",
];

// X and Y adjustments to individual states
const coordOffsets: Record<string, number[]> = {
  FL: [11, 3],
  AK: [0, -4],
  CA: [-7, 0],
  NY: [5, 0],
  MI: [13, 20],
  LA: [-10, -3],
  HI: [-10, 10],
  ID: [0, 10],
  WV: [-2, 4],
  KY: [10, 0],
  TN: [0, 4],
};

/**
 * These states are too small to have text labels
 */
const ignoredStates = [
  "VT",
  "NH",
  "MA",
  "RI",
  "CT",
  "NJ",
  "DE",
  "MD",
  "WI",
  "AS",
  "GU",
  "MP",
  "PR",
  "VI",
];

interface StatesData {
  id: string;
  name: string;
  total: number;
  days: number;
  per_capita_score: number;
  size: number;
  index_score: number;
  percent: number;
}

interface Datum extends StatesData {
  key: string;
}

const tableHeaders = [
  {
    key: "name" as const,
    label: "State",
  },
  {
    key: "days" as const,
    label: "Days",
  },
  {
    key: "per_capita_score" as const,
    label: "Per Capita",
    format: (value: number) => formatMetric(value, "overindex"),
  },
  {
    key: "total" as const,
    label: "Total",
    format: (value: number) => formatMetric(value, "total"),
  },
  {
    key: "index_score" as const,
    label: "Index",
    format: (value: number) => formatMetric(value, "overindex"),
  },
  {
    key: "percent" as const,
    label: "Percentage",
    format: (value: number) => formatMetric(value, "percentage"),
  },
];

export default function USStatesGraphAtom({
  data,
  title,
  description,
  spaceOptimized,
  metric = "total",
  historyIndex,
}: { historyIndex?: string } & SubISOGraph) {
  const {
    dataIterator,
    fullEntryData,
    selectedKeys,
    onClearFilters,
    onSelectKeys,
    onDownloadCSV,
    onChangeTitle,
    onChangeDescription,
    isEmpty,
    isPending,
    isGraphDataLoading,
  } = useEntryDataHandling<SubISOGraph, Datum>({
    data,
    historyIndex: historyIndex as string,
    dataKey: "states",
    getIterableData: (data) => {
      if (!data) return [];
      if (typeof data === "string") return [];

      // TODO: Improve type for US states
      return Object.values(data.states as Record<string, StatesData>).map(
        (d) => ({
          ...d,
          // @ts-expect-error The stateAbbrs is not typed
          abbr: stateAbbrs[d.id],
          key: d.id,
        })
      );
    },
    csvHeaders: tableHeaders,
  });
  const [showTable, setShowTable] = useState(false);

  const window = useWindowSize();
  const isSm = window.width < 640;

  const normalizedMetric = getMetricName(metric);

  const maxValue = dataIterator.map((d) => d[normalizedMetric]);

  const colorScale = scaleQuantize<string>([0, Math.max(...maxValue)], colors);

  return (
    <Graph isLoading={isPending}>
      <Graph.Header
        title={title || ""}
        description={description || ""}
        onChangeTitle={onChangeTitle}
        onChangeDescription={onChangeDescription}
      />
      <Graph.Actions className="justify-end">
        <Graph.CapturePNG />
        <Graph.DownloadCSV onClick={onDownloadCSV} />
        {spaceOptimized && <Graph.ClearFilters onClick={onClearFilters} />}
        <Graph.ToggleTable
          show={showTable}
          onToggle={() => setShowTable(!showTable)}
        />
      </Graph.Actions>
      <Graph.Content>
        {() =>
          showTable ? (
            <TableData<Datum>
              width="100%"
              height={500}
              data={
                spaceOptimized && fullEntryData.length > 0
                  ? fullEntryData
                  : dataIterator
              }
              isLoading={isGraphDataLoading}
              selectedKeys={spaceOptimized ? selectedKeys : []}
              onSelectKeys={onSelectKeys}
              headers={tableHeaders}
            />
          ) : (
            <div className="flex flex-row gap-4 mt-4 relative px-2 w-full max-sm:flex-col max-sm:h-auto">
              {isEmpty ? (
                <Graph.EmptyMessage />
              ) : (
                <>
                  <div className="flex-1 sm:mr-[220px]">
                    <ParentSize>
                      {({ width }) => {
                        const height = width / 2;
                        const centerX = width / 2;
                        const centerY = height / 2;
                        const scale = (width + height) / 1.5;

                        return width < 10 ? null : (
                          <svg
                            width="100%"
                            height={height}
                            viewBox={`6 -10 ${width} ${height}`}
                          >
                            <AlbersUsa<FeatureShape>
                              data={unitedStates}
                              scale={scale}
                              translate={[centerX, centerY - 25]}
                            >
                              {({ features }) =>
                                features.map(
                                  ({ feature, path, projection }, i) => {
                                    const coords: [number, number] | null =
                                      projection(geoCentroid(feature));
                                    // @ts-expect-error The stateAbbrs is not typed
                                    const abbr: string = stateAbbrs[feature.id];
                                    const hasData = dataIterator.find(
                                      (d) => d.id === feature.id
                                    );

                                    const color =
                                      hasData && hasData[normalizedMetric]
                                        ? colorScale(
                                            hasData[normalizedMetric] || 0
                                          )
                                        : "#CCC";

                                    if (coordOffsets[abbr] && coords) {
                                      coords[0] += coordOffsets[abbr][0];
                                      coords[1] += coordOffsets[abbr][1];
                                    }

                                    const stylesObj = {
                                      fill:
                                        colors.findIndex((c) => c === color) > 2
                                          ? "#fff"
                                          : "#303053",
                                      fontFamily: "sans-serif",
                                      cursor: "default",
                                    };

                                    if (abbr === "HI" || !hasData) {
                                      stylesObj.fill = "#303053";
                                    }

                                    return (
                                      <React.Fragment key={`map-feature-${i}`}>
                                        <path
                                          key={`map-feature-${i}`}
                                          d={path || ""}
                                          fill={color}
                                          stroke={"white"}
                                          strokeWidth={0.5}
                                        />
                                        {!ignoredStates.includes(abbr) && (
                                          <text
                                            transform={
                                              coords
                                                ? `translate(${coords})`
                                                : undefined
                                            }
                                            fontSize={Math.max(width / 75, 9)}
                                            style={stylesObj}
                                            textAnchor="middle"
                                          >
                                            {abbr}
                                          </text>
                                        )}
                                      </React.Fragment>
                                    );
                                  }
                                )
                              }
                            </AlbersUsa>
                          </svg>
                        );
                      }}
                    </ParentSize>
                  </div>
                  <TopDataInfoPanel className="absolute top-0 right-2 bottom-0 w-[220px] h-full max-sm:block max-sm:static max-sm:w-full">
                    {[...dataIterator]
                      .sort((c1, c2) =>
                        c1[normalizedMetric] > c2[normalizedMetric] ? -1 : 1
                      )
                      .slice(0, isSm ? 4 : 10)
                      .map((d) => (
                        <TopDataInfoPanelItem
                          key={d.id}
                          label={d.name}
                          value={formatMetric(d[normalizedMetric], metric)}
                        />
                      ))}
                  </TopDataInfoPanel>
                </>
              )}
            </div>
          )
        }
      </Graph.Content>
    </Graph>
  );
}
