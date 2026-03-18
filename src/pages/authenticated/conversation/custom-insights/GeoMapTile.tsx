import React, { useEffect, useMemo, useState } from "react";

import GeoChoroplethChart from "@/components/charts/GeoChoroplethChart";
import TableData from "@/components/charts/TableData";
import useWindowSize from "@/hooks/useWindowSize";
import downloadCSV from "@/lib/downloadCSV";
import formatMetric from "@/lib/formatMetric";
import { GRAPH_TYPES } from "@/lib/pptx-export/types";
import { countryIsoA2ToName, formatValue } from "@/lib/valueFormatters";
import { WorldMapGraph } from "@/models/HistoryItem/Graph";
import { useChartVisibility } from "@/stores/use-insights-store";

import Graph from "../assistant/atoms/Graph";

type GeoMapTileProps = {
  selectedData?: string[];
  disabled?: boolean;
  chartId: string;
  detailView?: boolean;
} & WorldMapGraph;

interface Datum {
  name: string;
  id: string;
  size: number;
  percent: number;
  region?: string;
  key: string;
}

const tableHeaders = [
  {
    key: "name" as const,
    label: "Country",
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
  {
    key: "region" as const,
    label: "Region",
  },
];

const GeoMapTile: React.FC<GeoMapTileProps> = ({
  data,
  title,
  description,
  disabled = false,
  chartId,
  detailView = false,
}) => {
  const { isHidden, remove } = useChartVisibility(chartId);
  const [showTable, setShowTable] = useState(false);
  const [newTitle, setNewTitle] = useState(title);
  const [newDescription, setNewDescription] = useState(description);

  const window = useWindowSize();
  const isSm = window.width < 640;

  const chartData = useMemo(() => {
    if (!data?.countries) return [];
    return Object.entries(data.countries).map(([key, country]) => ({
      ...country,
      name: countryIsoA2ToName(key),
      key,
      region: country.region || "",
    }));
  }, [data]);

  const isEmpty = chartData.length === 0;

  const topStats = useMemo(() => {
    return [...chartData]
      .sort((a, b) => (a.size > b.size ? -1 : 1))
      .slice(0, 9)
      .map((d) => ({ name: d.name, value: formatValue(d.size) }));
  }, [chartData]);

  const handleDownloadCSV = () => {
    const csvData = chartData.map((value) => [
      value.name,
      value.size,
      value.percent,
      value.region || "",
    ]);

    downloadCSV(
      ["Country", "Size", "Percentage", "Region"],
      csvData,
      "geo-data"
    );
  };

  useEffect(() => {
    setNewTitle(title);
    setNewDescription(description);
  }, [title, description]);

  if (isHidden) return null;

  return (
    <Graph>
      <Graph.Header
        title={newTitle || "Events by Country"}
        description={newDescription || ""}
        onChangeTitle={setNewTitle}
        onChangeDescription={setNewDescription}
        disabled={disabled || !detailView}
        onRemove={detailView ? undefined : remove}
      />
      {detailView && (
        <Graph.Actions className="justify-end">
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
            />
          ) : isEmpty ? (
            <Graph.EmptyMessage />
          ) : (
            <div className="flex flex-col gap-4 mt-4 px-2 w-full" data-graph-type={GRAPH_TYPES.GEO} data-geo-stats={JSON.stringify(topStats)}>
              <GeoChoroplethChart
                className="w-full"
                viewport="50 60 800 500"
                data={chartData}
                scoreKey="size"
              />
              <div className="grid grid-cols-3 gap-2 w-full bg-neutral-600 rounded-xl p-4">
                {[...chartData]
                  .sort((c1, c2) => (c1.size > c2.size ? -1 : 1))
                  .slice(0, isSm ? 6 : 9)
                  .map((countryData) => (
                    <div key={countryData.id} className="text-center">
                      <div className="text-p text-neutral-200 mb-1 truncate">
                        {countryData.name}
                      </div>
                      <div className="text-h5 sb">
                        {formatValue(countryData.size)}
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

export default GeoMapTile;
