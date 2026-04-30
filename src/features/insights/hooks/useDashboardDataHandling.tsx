import { useEffect, useMemo, useState } from "react";

import downloadCSV from "@/lib/downloadCSV";
import { DataTypes, GraphMetric } from "@/models/HistoryItem/Graph";

function useDashboardDataHandling<
  TData extends DataTypes,
  TResultData extends { key: string },
>({
  data,
  selectedData,
  metric: initialMetric,
  getIterableData,
  csvHeaders,
  getChartData,
  initialSelectedKeys,
  initialSavedMetric,
  onSettingsChange,
}: {
  data: TData;
  selectedData?: string[];
  metric?: GraphMetric;
  getIterableData: (data: TData) => TResultData[];
  getChartData?: (data: TResultData[], selected: string[]) => TResultData[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  csvHeaders?: { label: string; key: keyof TResultData; [x: string]: any }[];
  initialSelectedKeys?: string[];
  initialSavedMetric?: GraphMetric;
  onSettingsChange?: (settings: {
    selectedKeys?: string[];
    metric?: GraphMetric;
  }) => void;
}) {
  const [selectedKeys, setSelectedKeys] = useState<string[]>(
    initialSelectedKeys ?? []
  );
  const [metric, setMetric] = useState<GraphMetric>(
    initialSavedMetric ?? initialMetric ?? "total"
  );

  useEffect(() => {
    if (selectedData && !initialSelectedKeys) {
      setSelectedKeys(selectedData);
    }
  }, [selectedData, initialSelectedKeys]);

  useEffect(() => {
    if (!initialSavedMetric && initialMetric) {
      setMetric(initialMetric);
    }
  }, [initialMetric, initialSavedMetric]);

  const handleChangeMetric = (newMetric: GraphMetric) => {
    if (newMetric === undefined) return;
    setMetric(newMetric);
    onSettingsChange?.({ metric: newMetric });
  };

  const handleClearFilters = () => {
    setSelectedKeys([]);
    onSettingsChange?.({ selectedKeys: [] });
  };

  const handleSelectKeys = (keys: string[]) => {
    if (keys.length === 0) {
      handleClearFilters();
      return;
    }

    setSelectedKeys(keys);
    onSettingsChange?.({ selectedKeys: keys });
  };

  const dataIterator = useMemo(() => {
    if (typeof data === "string" || typeof data === "number") return [];
    const dataIterator = getIterableData(data);
    return dataIterator;
  }, [data, getIterableData]);

  const chartData = getChartData
    ? getChartData(
        dataIterator.sort((a, b) => {
          if (metric) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            return (b as any)[metric] - (a as any)[metric];
          }
          return 0;
        }),
        selectedKeys
      )
    : dataIterator
        .filter((d) =>
          selectedKeys.length > 0 ? selectedKeys.includes(d.key) : true
        )
        .sort((a, b) => {
          if (metric) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            return (b as any)[metric] - (a as any)[metric];
          }
          return 0;
        })
        .slice(0, selectedKeys.length > 0 ? undefined : 10);

  const handleDownloadCSV = () => {
    const csvData = chartData.map((value) => {
      const row = csvHeaders!.map(({ key }) => value[key]);
      return row;
    });

    downloadCSV(
      csvHeaders!.map(({ label }) => label),
      csvData,
      "data"
    );
  };

  const isEmpty = dataIterator.length === 0;

  return {
    dataIterator,
    chartData,
    selectedKeys,
    onClearFilters: handleClearFilters,
    onSelectKeys: handleSelectKeys,
    onChangeMetric: handleChangeMetric,
    onDownloadCSV: csvHeaders ? handleDownloadCSV : undefined,
    selectedMetric: metric,
    isEmpty,
  };
}

export default useDashboardDataHandling;
