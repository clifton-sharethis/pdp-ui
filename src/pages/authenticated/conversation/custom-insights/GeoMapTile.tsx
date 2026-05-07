import React, { useEffect, useMemo, useState } from "react";

import GeoChoroplethChart from "@/components/charts/GeoChoroplethChart";
import TableData from "@/components/charts/TableData";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useWindowSize from "@/hooks/useWindowSize";
import downloadCSV from "@/lib/downloadCSV";
import formatMetric from "@/lib/formatMetric";
import { GRAPH_TYPES } from "@/lib/pptx-export/types";
import { countryIsoA2ToName, formatValue } from "@/lib/valueFormatters";
import { WorldMapGraph } from "@/models/HistoryItem/Graph";
import { useChartSettings } from "@/stores/use-chart-settings-store";
import { useChartVisibility } from "@/stores/use-insights-store";

import Graph from "../assistant/atoms/Graph";

type GeoMapTileProps = {
  selectedData?: string[];
  disabled?: boolean;
  chartId: string;
  detailView?: boolean;
  useConversationStoreForVisibility?: boolean;
  onRemoveFromLayout?: () => void;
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
  useConversationStoreForVisibility = true,
  onRemoveFromLayout,
}) => {
  const { data: conversation } = useCurrentConversation();
  const { isHidden, remove } = useChartVisibility(chartId, {
    useConversationStore: useConversationStoreForVisibility,
  });
  const handleRemove = onRemoveFromLayout ?? remove;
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

  const chartData = useMemo(() => {
    if (!data?.countries) return [];
    return Object.entries(data.countries)
      .filter(([iso]) => Boolean(iso?.trim()))
      .map(([key, country]) => ({
        ...country,
        id: country.id || key,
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
    if (!saved?.title) setNewTitle(title);
    if (!saved?.description) setNewDescription(description);
  }, [title, description, saved?.title, saved?.description]);

  if (isHidden) return null;

  return (
    <Graph>
      <Graph.Header
        title={newTitle || "Events by Country"}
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
