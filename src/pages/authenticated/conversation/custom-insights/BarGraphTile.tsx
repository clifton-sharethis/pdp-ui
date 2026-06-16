import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";

import { HorizontalBarChart } from "@/components/charts/HorizontalBarChart";
import TableData from "@/components/charts/TableData";
import { useTrackPageView } from "@/features/insights/hooks/useTrackPageView";
import { useApplyConversationChanges } from "@/hooks/useApplyConversationChanges";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { formatCategories } from "@/lib/categories";
import { createLabelFormatter } from "@/lib/chartUtils";
import formatMetric from "@/lib/formatMetric";
import { BarGraph, GraphMetric } from "@/models/HistoryItem/Graph";
import { useChartSettings } from "@/stores/use-chart-settings-store";
import { useChartVisibility } from "@/stores/use-insights-store";

import useDashboardDataHandling from "./useDashboardDataHandling";
import Graph from "../assistant/atoms/Graph";

type BarGraphAtomProps = {
  selectedData: string[];
  disabled?: boolean;
  chartId: string;
  detailView?: boolean;
  onAddTopicAsKeyword?: (topic: string) => void;
  useConversationStoreForVisibility?: boolean;
  /** When set (e.g. CSM), "Remove chart" uses this instead of the conversation insights store. */
  onRemoveFromLayout?: () => void;
} & BarGraph;

interface Datum {
  name: string;
  key: string;
  total: number;
  overindex: number;
  percentage: number;
}

const BarGraphTile: React.FC<BarGraphAtomProps> = ({
  data,
  selectedData,
  title,
  description,
  field,
  metric,
  disabled = false,
  chartId,
  detailView = false,
  onAddTopicAsKeyword: onAddTopicAsKeywordProp,
  useConversationStoreForVisibility = true,
  onRemoveFromLayout,
}) => {
  const queryClient = useQueryClient();
  const { data: conversation } = useCurrentConversation();
  const { applyChanges } = useApplyConversationChanges();
  const trackEvent = useTrackPageView();

  const { isHidden, remove } = useChartVisibility(chartId, {
    useConversationStore: useConversationStoreForVisibility,
  });
  const handleRemove = onRemoveFromLayout ?? remove;

  const { savedSettings: saved, update: updateSettings } = useChartSettings(
    conversation?._id,
    chartId
  );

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

  const addTopicAsKeyword = async (topic: string) => {
    if (onAddTopicAsKeywordProp) {
      onAddTopicAsKeywordProp(topic);
      return;
    }
    if (!conversation) return;

    const existingKeywords = conversation.audience?.keywords || [];

    if (existingKeywords.includes(topic)) {
      toast.warning(`Topic "${topic}" is already a keyword.`);
      return;
    }

    try {
      await applyChanges({ thread: "keywords", delta: { additions: [topic] } });
      queryClient.invalidateQueries({
        queryKey: ["suggested-predictors", conversation._id],
      });
      queryClient.invalidateQueries({
        queryKey: ["keywordSizes", conversation._id],
      });
      toast.success(`Topic "${topic}" added as a keyword.`);
    } catch {
      toast.error(`Failed to add topic "${topic}" as a keyword.`);
    }
  };

  const {
    chartData,
    dataIterator,
    selectedKeys,
    onSelectKeys,
    onChangeMetric,
    onDownloadCSV,
    onClearFilters,
    selectedMetric = metric,
    isEmpty,
  } = useDashboardDataHandling<BarGraph["data"], Datum>({
    data,
    selectedData,
    getIterableData: (data) => {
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
    metric,
    initialSelectedKeys: saved?.selectedKeys,
    initialSavedMetric: saved?.metric as GraphMetric | undefined,
    onSettingsChange: (s: { selectedKeys?: string[]; metric?: GraphMetric }) =>
      updateSettings(s),
  });
  const [showTable, setShowTable] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const height = chartData.length * 40 + 80;
  const [newTitle, setNewTitle] = useState(saved?.title ?? title);
  const [newDescription, setNewDescription] = useState(
    saved?.description ?? description
  );

  useEffect(() => {
    if (!saved?.title) setNewTitle(title);
    if (!saved?.description) setNewDescription(description);
  }, [title, description, saved?.title, saved?.description]);

  const createTopicLabelFormatter = (width: number) =>
    createLabelFormatter<Datum>({
      width,
      formatLabel: (name) =>
        shouldFormatLabels ? formatCategories(name) : name,
      actions:
        field === "concepts" &&
        (onAddTopicAsKeywordProp || conversation)
          ? [
              {
                icon: <Plus className="text-purple-700" size={18} />,
                onClick: (name) => void addTopicAsKeyword(name),
                className: "p-0 remove-from-png",
              },
            ]
          : [],
    });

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
          <Graph.CapturePNG
            onClick={() =>
              trackEvent({
                eventName: "insights-png-download",
                conversationId: conversation?._id,
              })
            }
          />
          <Graph.DownloadCSV
            onClick={() => {
              onDownloadCSV?.();
              trackEvent({
                eventName: "insights-csv-download",
                conversationId: conversation?._id,
              });
            }}
          />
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
        </Graph.Actions>
      )}
      <Graph.Content>
        {({ width }) =>
          showTable ? (
            <TableData<Datum>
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
          ) : (
            <HorizontalBarChart
              width={width}
              data={chartData}
              height={height}
              metric={selectedMetric}
              shouldFormatLabels={shouldFormatLabels}
              labelFormatter={
                field === "concepts"
                  ? createTopicLabelFormatter(width)
                  : undefined
              }
            />
          )
        }
      </Graph.Content>
    </Graph>
  );
};

export default BarGraphTile;
