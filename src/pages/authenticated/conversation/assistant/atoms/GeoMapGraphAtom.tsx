import { useState } from "react";

import Graph from "./Graph";
import useEntryDataHandling from "./useEntryDataHandling";
import GeoChoroplethChart from "../../../../../components/charts/GeoChoroplethChart";
import TableData from "../../../../../components/charts/TableData";
import TopDataInfoPanel, {
  TopDataInfoPanelItem,
} from "../../../../../components/TopDataInfoPanel";
import useWindowSize from "../../../../../hooks/useWindowSize";
import formatMetric from "../../../../../lib/formatMetric";
import {
  countryIsoA2ToName,
  formatValue,
} from "../../../../../lib/valueFormatters";
import { WorldMapGraph } from "../../../../../models/HistoryItem/Graph";


type GeoMapGraphProps = {
  historyIndex?: string;
} & WorldMapGraph;

interface Datum {
  name: string;
  id: string;
  size: number;
  days: number;
  per_capita_score: number;
  percent: number;
  population: number;
  region: string;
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
    key: "days" as const,
    label: "Days",
  },
  {
    key: "per_capita_score" as const,
    label: "Per Capita",
    format: (value: number) => formatMetric(value, "overindex"),
  },
  {
    key: "percent" as const,
    label: "Percentage",
    format: (value: number) => formatMetric(value, "percentage"),
  },
  {
    key: "population" as const,
    label: "Total",
    format: (value: number) => formatMetric(value, "total"),
  },
  {
    key: "region" as const,
    label: "Region",
  },
];

const GeoMapGraphAtom = ({
  data,
  title,
  description,
  spaceOptimized,
  historyIndex,
}: GeoMapGraphProps) => {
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
  } = useEntryDataHandling<WorldMapGraph, Datum>({
    data,
    historyIndex: historyIndex as string,
    dataKey: "countries",
    getIterableData: (data) => {
      if (!data) return [];
      if (typeof data === "string") return [];

      return Object.entries(data.countries).map(([name, country]) => ({
        ...country,
        name: countryIsoA2ToName(name),
        key: name,
      }));
    },
    csvHeaders: tableHeaders,
  });
  const [showTable, setShowTable] = useState(false);

  const window = useWindowSize();
  const isSm = window.width < 640;
  const chartData = dataIterator;

  return (
    <Graph isLoading={isPending}>
      <Graph.Header
        title={title || "Events by Country"}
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
              isLoading={isGraphDataLoading}
              data={
                spaceOptimized && fullEntryData.length > 0
                  ? fullEntryData
                  : chartData
              }
              headers={tableHeaders}
              selectedKeys={spaceOptimized ? selectedKeys : []}
              onSelectKeys={onSelectKeys}
            />
          ) : (
            <div className="flex flex-row gap-4 mt-4 relative px-2 w-full max-sm:flex-col max-sm:h-auto">
              {isEmpty ? (
                <Graph.EmptyMessage />
              ) : (
                <>
                  <GeoChoroplethChart
                    className="flex-1 sm:mr-[220px]"
                    viewport="50 60 800 500"
                    data={dataIterator}
                    scoreKey="size"
                  />
                  <TopDataInfoPanel className="absolute top-0 right-2 bottom-0 w-[220px] h-full max-sm:block max-sm:static max-sm:w-full">
                    {[...dataIterator]
                      .sort((c1, c2) => (c1.size > c2.size ? 1 : 1))
                      .slice(0, isSm ? 4 : 10)
                      .map((countryData) => (
                        <TopDataInfoPanelItem
                          key={countryData.id}
                          label={countryData.name}
                          value={formatValue(countryData.size)}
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
};

export default GeoMapGraphAtom;
