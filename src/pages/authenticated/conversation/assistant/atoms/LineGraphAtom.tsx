import { ParentSize } from "@visx/responsive";
import dayjs from "dayjs";
import { useState } from "react";

import Graph from "./Graph";
import useEntryDataHandling from "./useEntryDataHandling";
import LineChart from "../../../../../components/charts/LineChart";
import TableData from "../../../../../components/charts/TableData";
import Select from "../../../../../components/Select";
import formatMetric from "../../../../../lib/formatMetric";
import { LineGraph } from "../../../../../models/HistoryItem/Graph";

type LineGraphAtomProps = {
  historyIndex?: string;
} & LineGraph;

type Interval = "daily" | "weekly" | "monthly";

const INTERVAL_OPTIONS = [
  {
    label: "Show monthly",
    value: "monthly",
  },
  {
    label: "Show weekly",
    value: "weekly",
  },
  {
    label: "Show daily",
    value: "daily",
  },
];

function getIntervalObject(interval: Interval) {
  return INTERVAL_OPTIONS.find((option) => option.value === interval);
}

interface Datum {
  date: Date;
  events: number;
  key: string;
}

const LineGraphAtom: React.FC<LineGraphAtomProps> = ({
  title,
  description,
  data,
  historyIndex,
  spaceOptimized,
}) => {
  const [interval, setInterval] = useState<Interval>("weekly");

  const tableHeaders = [
    {
      key: "date" as const,
      label: "Date",
      format: (value: string) =>
        dayjs(value).format(interval === "monthly" ? "MMM YYYY" : "MMM DD"),
    },
    {
      key: "events" as const,
      label: "Events",
      format: (value: number) => formatMetric(value, "total"),
    },
  ];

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
  } = useEntryDataHandling<LineGraph, Datum>({
    data,
    historyIndex: historyIndex || "",
    dataKey: interval,
    getIterableData: (data) =>
      Object.entries(data[interval]).map(([date, value]) => ({
        date: dayjs(date, { format: "YYYYMMDD" }).toDate(),
        events: value,
        key: date,
      })),
    csvHeaders: tableHeaders,
  });
  const [showTable, setShowTable] = useState(false);

  // TODO: Improve formatting approach
  const xAxis = {
    dataKey: "date",
    format: interval === "monthly" ? "MMM YYYY" : "MMM DD",
    interval,
  };
  const lines = [{ dataKey: "events" }];

  return (
    <Graph isLoading={isPending}>
      <Graph.Header
        title={title || "Events by Date"}
        description={description || ""}
        onChangeTitle={onChangeTitle}
        onChangeDescription={onChangeDescription}
      />
      <Graph.Actions className="justify-end">
        <Graph.CapturePNG />
        <Graph.DownloadCSV onClick={onDownloadCSV} />
        {spaceOptimized && <Graph.ClearFilters onClick={onClearFilters} />}
        <div className="flex-0 w-[200px]">
          {/* TODO: Create a good select component */}
          <Select
            isSearchable={false}
            withContainer
            options={INTERVAL_OPTIONS}
            value={getIntervalObject(interval)}
            onChange={(newVal: { value: string }) => {
              setInterval(newVal.value as Interval);
            }}
            className="border border-neutral-400 rounded-md bg-white"
          />
        </div>
        <Graph.ToggleTable
          show={showTable}
          onToggle={() => setShowTable(!showTable)}
        />
      </Graph.Actions>
      <Graph.Content>
        {({ height }) =>
          showTable ? (
            <TableData<Datum>
              width="100%"
              height={height}
              data={spaceOptimized ? fullEntryData : dataIterator}
              isLoading={isGraphDataLoading}
              selectedKeys={spaceOptimized ? selectedKeys : []}
              onSelectKeys={onSelectKeys}
              headers={tableHeaders}
            />
          ) : isEmpty ? (
            <Graph.EmptyMessage />
          ) : (
            <ParentSize>
              {({ width }) => (
                <LineChart
                  data={dataIterator}
                  lines={lines}
                  xAxis={xAxis}
                  width={width}
                  height={300}
                />
              )}
            </ParentSize>
          )
        }
      </Graph.Content>
    </Graph>
  );
};

export default LineGraphAtom;
