import { AlbersUsa } from "@visx/geo";
import { ParentSize } from "@visx/responsive";
import { geoCentroid } from "d3-geo";
import { scaleQuantize } from "d3-scale";
import React, { useEffect, useMemo, useState } from "react";
import * as topojson from "topojson-client";

import TableData from "@/components/charts/TableData";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useWindowSize from "@/hooks/useWindowSize";
import downloadCSV from "@/lib/downloadCSV";
import formatMetric from "@/lib/formatMetric";
import { GRAPH_TYPES } from "@/lib/pptx-export/types";
import stateAbbrs from "@/lib/us-abbr.json";
import topology from "@/lib/usa-topo.json";
import { SubISOGraph } from "@/models/HistoryItem/Graph";
import { getMetricName } from "@/models/USStatesData";
import { useChartSettings } from "@/stores/use-chart-settings-store";
import { useChartVisibility } from "@/stores/use-insights-store";

import Graph from "../assistant/atoms/Graph";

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

function fips2(id: string | number | undefined): string {
  if (id === undefined || id === null) return "";
  return String(id).padStart(2, "0");
}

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
  size: number;
  indexScore: number;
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
    key: "size" as const,
    label: "Size",
    format: (value: number) => formatMetric(value, "total"),
  },
  {
    key: "percent" as const,
    label: "Percentage",
    format: (value: number) => formatMetric(value, "percentage"),
  },
];

type USStatesTileProps = {
  selectedData?: string[];
  disabled?: boolean;
  chartId: string;
  detailView?: boolean;
  useConversationStoreForVisibility?: boolean;
  onRemoveFromLayout?: () => void;
} & SubISOGraph;

const USStatesTile: React.FC<USStatesTileProps> = ({
  data,
  title,
  description,
  metric = "total",
  disabled = false,
  chartId,
  detailView = false,
  useConversationStoreForVisibility = true,
  onRemoveFromLayout,
}) => {
  const { isHidden, remove } = useChartVisibility(chartId, {
    useConversationStore: useConversationStoreForVisibility,
  });
  const handleRemove = onRemoveFromLayout ?? remove;
  const { data: conversation } = useCurrentConversation();
  const { savedSettings: saved, update: updateSettings } = useChartSettings(
    conversation?._id,
    chartId
  );
  const [showTable, setShowTable] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [newTitle, setNewTitle] = useState(saved?.title ?? title);
  const [newDescription, setNewDescription] = useState(
    saved?.description ?? description
  );

  const window = useWindowSize();
  const isSm = window.width < 640;

  const normalizedMetric = getMetricName(metric);

  const topStats = useMemo(() => {
    if (!data?.states) return [];
    const key = getMetricName(metric);
    return Object.values(data.states as Record<string, StatesData>)
      .map((row) => {
        const indexVal = row.indexScore ?? 0;
        return {
          ...row,
          indexScore: row.indexScore ?? indexVal,
        };
      })
      .sort((a, b) => (a[key] > b[key] ? -1 : 1))
      .slice(0, 9)
      .map((d) => ({ name: d.name, value: formatMetric(d[key], metric) }));
  }, [data, metric]);

  const chartData = useMemo(() => {
    if (!data?.states) return [];
    return Object.values(data.states as Record<string, StatesData>).map((d) => {
      const id = fips2(d.id);
      const indexVal = d.indexScore ?? 0;
      return {
        ...d,
        id,
        indexScore: d.indexScore ?? indexVal,
        // @ts-expect-error The stateAbbrs is not typed
        abbr: stateAbbrs[id],
        key: id,
      };
    });
  }, [data]);

  const isEmpty = chartData.length === 0;

  const maxValue = chartData.map((d) => Number(d[normalizedMetric]) || 0);
  const maxMetric = maxValue.length ? Math.max(...maxValue) : 0;
  const colorScale = scaleQuantize<string>([0, maxMetric || 1], colors);

  const handleDownloadCSV = () => {
    const csvData = chartData.map((value) => [
      value.name,
      value.size,
      value.indexScore,
      value.percent,
    ]);

    downloadCSV(
      ["State", "Size", "Index", "Percentage"],
      csvData,
      "us-states-data"
    );
  };

  useEffect(() => {
    if (!saved?.title) setNewTitle(title);
    if (!saved?.description) setNewDescription(description);
  }, [title, description, saved?.title, saved?.description]);

  if (isHidden) return null;

  return (
    <Graph>
      <Graph.Header
        title={newTitle || "Events by US State"}
        description={newDescription || ""}
        onChangeTitle={(t) => {
          setNewTitle(t);
          updateSettings({ title: t });
        }}
        onChangeDescription={(d) => {
          setNewDescription(d);
          updateSettings({ description: d });
        }}
        disabled={disabled || !detailView}
        onRemove={detailView ? undefined : handleRemove}
      />
      {detailView && (
        <Graph.Actions className="justify-end">
          {showTable && (
            <Graph.Search
              value={searchTerm}
              onChange={setSearchTerm}
              onClear={() => setSearchTerm("")}
            />
          )}
          <Graph.CapturePNG />
          <Graph.DownloadCSV onClick={handleDownloadCSV} />
          <Graph.ToggleTable
            show={showTable}
            onToggle={() => setShowTable(!showTable)}
          />
        </Graph.Actions>
      )}
      <Graph.Content>
        {() =>
          showTable ? (
            <TableData<Datum>
              width="100%"
              height={500}
              data={chartData}
              headers={tableHeaders}
              selectedKeys={[]}
              onSelectKeys={() => {}}
              searchTerm={searchTerm}
              initialSort={
                saved?.sortBy
                  ? `${saved.sortBy},${saved.sortDir ?? "-1"}`
                  : undefined
              }
              onSortChange={(s) => {
                if (!s) return;
                const [key, dir] = s.split(",");
                updateSettings({ sortBy: key, sortDir: dir });
              }}
            />
          ) : isEmpty ? (
            <Graph.EmptyMessage />
          ) : (
            <div
              className="flex flex-col gap-4 mt-4 px-2 w-full"
              data-graph-type={GRAPH_TYPES.GEO}
              data-geo-stats={JSON.stringify(topStats)}
            >
              <div className="w-full" data-geo-map>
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
                            features.map(({ feature, path, projection }, i) => {
                              const coords: [number, number] | null =
                                projection(geoCentroid(feature));
                              const featureFips = fips2(feature.id);
                              // @ts-expect-error The stateAbbrs is not typed
                              const abbr: string = stateAbbrs[featureFips];
                              const hasData = chartData.find(
                                (d) => d.id === featureFips
                              );

                              const color =
                                hasData && hasData[normalizedMetric]
                                  ? colorScale(hasData[normalizedMetric] || 0)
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
                            })
                          }
                        </AlbersUsa>
                      </svg>
                    );
                  }}
                </ParentSize>
              </div>
              <div className="grid grid-cols-3 gap-2 w-full bg-neutral-600 rounded-xl p-4">
                {[...chartData]
                  .sort((c1, c2) =>
                    c1[normalizedMetric] > c2[normalizedMetric] ? -1 : 1
                  )
                  .slice(0, isSm ? 6 : 9)
                  .map((d) => (
                    <div key={d.id} className="text-center">
                      <div className="text-p text-neutral-200 mb-1 truncate">
                        {d.name}
                      </div>
                      <div className="text-h5 sb">
                        {formatMetric(d[normalizedMetric], metric)}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )
        }
      </Graph.Content>
    </Graph>
  );
};

export default USStatesTile;
