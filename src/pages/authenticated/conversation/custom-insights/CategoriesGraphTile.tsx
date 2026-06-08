import { useEffect, useState } from "react";

import CategoryWorldCloud from "@/components/CategoryWordCloud";
import {
  HorizontalBarChart,
  Datum as ChartDatum,
} from "@/components/charts/HorizontalBarChart";
import TableData from "@/components/charts/TableData";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { formatCategories } from "@/lib/categories";
import formatMetric from "@/lib/formatMetric";
import { CategoryBarGraph, GraphMetric } from "@/models/HistoryItem/Graph";
import { useChartSettings } from "@/stores/use-chart-settings-store";
import { useChartVisibility } from "@/stores/use-insights-store";

import useDashboardDataHandling from "./useDashboardDataHandling";
import { useCategoryGraphActions } from "../assistant/atoms/CategoryBarGraphAtom";
import Graph from "../assistant/atoms/Graph";

type CategoryBarGraphAtom = {
  className?: string;
  selectedData: string[];
  disabled?: boolean;
  chartId: string;
  detailView?: boolean;
  readOnly?: boolean;
  onRemoveFromLayout?: () => void;
} & CategoryBarGraph;

export const categoryColors = ["#590094", "#CE4789", "#2F82C4"];

const LEVEL_LABELS = {
  L1: "Level 1",
  L2: "Level 2",
  L3: "Level 3",
};

const CategoryGraphTile = ({
  data,
  selectedData,
  title,
  description,
  metric,
  disabled = false,
  chartId,
  detailView = false,
  readOnly = false,
  useConversationStoreForVisibility = true,
  onRemoveFromLayout,
}: CategoryBarGraphAtom & {
  useConversationStoreForVisibility?: boolean;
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

  const tableHeaders = [
    {
      label: "Name",
      key: "name" as const,
      format: (value: string) =>
        value.split("/").slice(1).map(formatCategories).join(" > "),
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

  const { view, levels, Actions, createLabelFormatter } =
    useCategoryGraphActions({ readOnly });

  const {
    dataIterator,
    chartData,
    selectedKeys,
    onClearFilters,
    onSelectKeys,
    onChangeMetric,
    onDownloadCSV,
    selectedMetric = metric,
    isEmpty,
  } = useDashboardDataHandling<CategoryBarGraph["data"], ChartDatum>({
    data,
    selectedData,
    getIterableData: (data): ChartDatum[] => {
      if (!data) return [];
      if (typeof data === "string") return [];

      const flatData = Object.entries(data)
        .filter(([, datum]) =>
          levels.find((selectedLevel) => datum.level === selectedLevel)
        )
        .reduce((acc, [key, datum]) => {
          const colorIndex = ["L1", "L2", "L3"].indexOf(datum.level);

          return [
            ...acc,
            {
              name: datum.key || key,
              key: datum.key || key,
              ...datum,
              backgroundColor: categoryColors[colorIndex],
              group: LEVEL_LABELS[datum.level as keyof typeof LEVEL_LABELS],
            },
          ];
        }, [] as ChartDatum[]);

      return flatData.filter(
        (d) => !(d.name.length === 0 || d.name === "nodata")
      );
    },
    getChartData: (data, selected) => {
      return (
        view?.view === "category"
          ? data.filter(
              (row) =>
                row.name.startsWith(view.category) && row.name !== view.category
            )
          : data
              .filter((row) => levels.includes(row.level))
              .filter((row) =>
                selected.length > 0 ? selected.includes(row.key) : true
              )
      ).slice(0, selected.length > 0 && view === null ? undefined : 10);
    },
    metric,
    csvHeaders: tableHeaders,
    initialSelectedKeys: saved?.selectedKeys,
    initialSavedMetric: saved?.metric as GraphMetric | undefined,
    onSettingsChange: (s) => updateSettings(s),
  });
  const [showTable, setShowTable] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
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
        <Graph.Actions>
          {Actions}
          <div className="ml-auto flex items-center gap-2 flex-wrap justify-end">
            {view === null && showTable && (
              <Graph.Search
                value={searchTerm}
                onChange={setSearchTerm}
                onClear={() => setSearchTerm("")}
              />
            )}
            <Graph.CapturePNG />
            {view === null && (
              <>
                <Graph.DownloadCSV onClick={onDownloadCSV} />
                {selectedKeys.length > 0 && (
                  <Graph.ClearFilters onClick={onClearFilters} />
                )}
                {!showTable && (
                  <Graph.SelectMetric
                    metric={selectedMetric}
                    metrics={["total", "percentage", "overindex"]}
                    onChange={onChangeMetric}
                  />
                )}
                <Graph.ToggleTable
                  show={showTable}
                  onToggle={() => setShowTable(!showTable)}
                />
              </>
            )}
          </div>
        </Graph.Actions>
      )}
      <Graph.Content>
        {({ width }) =>
          showTable ? (
            <TableData<ChartDatum>
              width={width}
              height={10 * 40 + 80}
              data={dataIterator}
              headers={tableHeaders}
              selectedKeys={selectedKeys}
              onSelectKeys={onSelectKeys}
              searchTerm={searchTerm}
              initialSort={saved?.sortBy ? `${saved.sortBy},${saved.sortDir ?? "-1"}` : undefined}
              onSortChange={(s) => {
                if (!s) return;
                const [key, dir] = s.split(",");
                updateSettings({ sortBy: key, sortDir: dir });
              }}
            />
          ) : isEmpty ? (
            <Graph.EmptyMessage />
          ) : view?.view === "wordcloud" ? (
            <CategoryWorldCloud
              width={width}
              height={chartData.length * 40 + 80}
              category={view.category}
            />
          ) : (
            <HorizontalBarChart
              width={width}
              height={chartData.length * 40 + 80}
              data={chartData}
              metric={selectedMetric}
              labelFormatter={createLabelFormatter(width)}
            />
          )
        }
      </Graph.Content>
    </Graph>
  );
};

export default CategoryGraphTile;
