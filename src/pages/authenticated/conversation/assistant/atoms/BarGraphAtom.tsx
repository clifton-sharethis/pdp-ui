import React, { useMemo, useState } from "react";

import { formatCategories } from "../../../../../lib/categories";
import formatMetric from "../../../../../lib/formatMetric";
import { BarGraph } from "../../../../../models/HistoryItem/Graph";
import { HorizontalBarChart } from "../../../../../components/charts/HorizontalBarChart";
import TableData from "../../../../../components/charts/TableData";
import Graph from "./Graph";
import useEntryDataHandling from "./useEntryDataHandling";

type BarGraphAtomProps = {
  historyIndex?: string;
} & BarGraph;

interface Datum {
  name: string;
  key: string;
  total: number;
  overindex: number;
  percentage: number;
}

const BarGraphAtom: React.FC<BarGraphAtomProps> = ({
  data,
  spaceOptimized,
  title,
  field,
  description,
  metric,
  historyIndex,
}) => {
  const [showTable, setShowTable] = useState(false);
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
    isEmpty,
    isPending,
    isGraphDataLoading,
  } = useEntryDataHandling<BarGraph, Datum>({
    data,
    historyIndex: historyIndex as string,
    getIterableData: (data: BarGraph["data"]): Datum[] => {
      if (!data) return [];
      if (typeof data === "string") return [];

      return Object.entries(data)
        .map(([label, value]) => ({
          name: label,
          key: label,
          total: value.total,
          overindex: value.overindex,
          percentage: value.percentage,
        }))
        .sort((a, b) => b[metric] - a[metric])
        .filter((d) => !(d.name.length === 0 || d.name === "nodata"));
    },
    csvHeaders: tableHeaders,
  });

  const chartData = useMemo(
    () =>
      dataIterator
        .sort((a, b) => b[metric] - a[metric])
        .slice(0, spaceOptimized ? undefined : 10),
    [dataIterator, spaceOptimized, metric]
  );

  const height = chartData.length * 40 + 80;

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
        {!showTable && (
          <Graph.SelectMetric
            metric={metric}
            metrics={["overindex", "percentage", "total"]}
            onChange={onChangeMetric}
          />
        )}
        <Graph.ToggleTable
          show={showTable}
          onToggle={() => setShowTable(!showTable)}
        />
      </Graph.Actions>
      <Graph.Content>
        {({ width }) =>
          showTable ? (
            <TableData<Datum>
              width={width}
              height={10 * 40 + 80}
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
          ) : isEmpty ? (
            <Graph.EmptyMessage />
          ) : (
            <HorizontalBarChart
              width={width}
              data={chartData}
              height={height}
              metric={metric}
              shouldFormatLabels={shouldFormatLabels}
            />
          )
        }
      </Graph.Content>
    </Graph>
  );
};

export default BarGraphAtom;
