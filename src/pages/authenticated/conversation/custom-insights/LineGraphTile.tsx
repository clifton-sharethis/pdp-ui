import dayjs from "dayjs";
import { useEffect, useState } from "react";

import LineChart from "@/components/charts/LineChart";
import TableData from "@/components/charts/TableData";
import Select from "@/components/Select";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import formatMetric from "@/lib/formatMetric";
import { LineGraph } from "@/models/HistoryItem/Graph";
import { useChartSettings } from "@/stores/use-chart-settings-store";
import { useChartVisibility } from "@/stores/use-insights-store";

import useDashboardDataHandling from "./useDashboardDataHandling";
import Graph from "../assistant/atoms/Graph";

type LineGraphAtomProps = {
  historyIndex?: string;
  disabled?: boolean;
  chartId: string;
  detailView?: boolean;
  useConversationStoreForVisibility?: boolean;
  onRemoveFromLayout?: () => void;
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

const LineGraphTile: React.FC<LineGraphAtomProps> = ({
  title,
  description,
  data,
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

  const [interval, setInterval] = useState<Interval>(
    (saved?.interval as Interval) ?? "weekly"
  );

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
    chartData,
    selectedKeys,
    onClearFilters,
    onSelectKeys,
    onDownloadCSV,
    isEmpty,
  } = useDashboardDataHandling<LineGraph["data"], Datum>({
    data,
    getIterableData: (data) =>
      Object.entries(data[interval]).map(([date, value]) => ({
        date: dayjs(date, { format: "YYYYMMDD" }).toDate(),
        events: value,
        key: date,
      })),
    getChartData: (data, selected) => {
      return data.filter((d) =>
        selected.length > 0 ? selected.includes(d.key) : true
      );
    },
    csvHeaders: tableHeaders,
    initialSelectedKeys: saved?.selectedKeys,
    onSettingsChange: (s) => updateSettings(s),
  });
  const [showTable, setShowTable] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // TODO: Improve formatting approach
  const xAxis = {
    dataKey: "date",
    format: interval === "monthly" ? "MMM YYYY" : "MMM DD",
    interval,
  };
  const lines = [{ dataKey: "events" }];

  const [newTitle, setNewTitle] = useState(saved?.title ?? title);
  const [newDescription, setNewDescription] = useState(
    saved?.description ?? description
  );

  useEffect(() => {
    if (!saved?.title) setNewTitle(title);
    if (!saved?.description) setNewDescription(description);
  }, [title, description, saved?.title, saved?.description]);

  if (isHidden) {
    return null;
  }

  return (
    <Graph>
      <Graph.Header
        title={newTitle || ""}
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
          <Graph.DownloadCSV onClick={onDownloadCSV} />
          {selectedKeys.length > 0 && (
            <Graph.ClearFilters onClick={onClearFilters} />
          )}
          <div className="flex-0 w-[200px]">
            {/* TODO: Create a good select component */}
            <Select
              isSearchable={false}
              withContainer
              options={INTERVAL_OPTIONS}
              value={getIntervalObject(interval)}
              onChange={(newVal: { value: Interval }) => {
                setInterval(newVal.value);
                updateSettings({ interval: newVal.value });
              }}
              className="border border-neutral-400 rounded-md bg-white"
            />
          </div>
          <Graph.ToggleTable
            show={showTable}
            onToggle={() => setShowTable(!showTable)}
          />
        </Graph.Actions>
      )}
      <Graph.Content>
        {({ width, height }) =>
          showTable ? (
            <TableData<Datum>
              width="100%"
              height={height}
              data={dataIterator}
              selectedKeys={selectedKeys}
              onSelectKeys={onSelectKeys}
              headers={tableHeaders}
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
            <LineChart
              data={chartData}
              lines={lines}
              xAxis={xAxis}
              width={width}
              height={300}
            />
          )
        }
      </Graph.Content>
    </Graph>
  );
};

export default LineGraphTile;
