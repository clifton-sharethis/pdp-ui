import { useQuery } from "@tanstack/react-query";
import { CircleOff, Loader2 } from "lucide-react";
import { memo, useState, useMemo } from "react";

import BarChartComponent from "@/components/charts/BarChart";
import TableData from "@/components/charts/TableData";
import { useDemographicsData } from "@/hooks/useDemographicsData";
import downloadCSV from "@/lib/downloadCSV";
import formatMetric from "@/lib/formatMetric";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import {
  type DemographicChartType,
  type DemographicsInsightsData,
} from "@/models/DemographicsInsightsData";
import { useChartSettings } from "@/stores/use-chart-settings-store";
import { useChartVisibility } from "@/stores/use-insights-store";

import Graph from "../assistant/atoms/Graph";

interface SingleDemographicTileProps {
  conversation?: Conversation;
  /** When set, skips conversation demographics fetch. */
  externalDemographicsData?: DemographicsInsightsData;
  /** Required when using external data (e.g. model name). */
  audienceLabel: string;
  demographicType: DemographicChartType;
  title: string;
  description: string;
  disabled?: boolean;
  chartId: string;
  detailView?: boolean;
  useConversationStoreForVisibility?: boolean;
  onRemoveFromLayout?: () => void;
}

type DemographicsMetric = "percentage" | "total" | "overindex";

const CHART_TYPE_LABELS: Record<DemographicChartType, string> = {
  ages: "Age",
  dwelling_types: "Dwelling Type",
  education: "Education",
  genders: "Gender",
  home_owner: "Home Ownership",
  household_incomes: "Household Income",
  incomes: "Income",
  marital_statuses: "Marital Status",
  net_worths: "Net Worth",
  occupation_categories: "Occupation",
  political_parties: "Political Party",
};

const FALLBACK_DEMOGRAPHIC_ORDER: Partial<
  Record<DemographicChartType, string[]>
> = {
  ages: ["18To24", "25To34", "35To44", "45To54", "55To64", "greaterThan64"],
};

/** Maps API-returned camelCase keys to the human-readable labels the Audience Builder shows. */
const DEMOGRAPHIC_LABEL_MAPPING: Partial<
  Record<DemographicChartType, Record<string, string>>
> = {
  ages: {
    "18To24": "18 to 24",
    "25To34": "25 to 34",
    "35To44": "35 to 44",
    "45To54": "45 to 54",
    "55To64": "55 to 64",
    greaterThan64: "Greater than 64",
  },
  genders: {
    male: "Male",
    female: "Female",
  },
};

function prettyLabel(demographicType: DemographicChartType, key: string): string {
  return DEMOGRAPHIC_LABEL_MAPPING[demographicType]?.[key] ?? key;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function isEmpty(obj: any) {
  if (!obj) return true;
  return Object.values(obj).every((v) => typeof v === "undefined");
}

const SingleDemographicTile = ({
  conversation,
  externalDemographicsData,
  audienceLabel,
  demographicType,
  title,
  disabled = false,
  chartId,
  detailView = false,
  useConversationStoreForVisibility = true,
  onRemoveFromLayout,
}: SingleDemographicTileProps) => {
  const { isHidden, remove } = useChartVisibility(chartId, {
    useConversationStore: useConversationStoreForVisibility,
  });
  const handleRemove = onRemoveFromLayout ?? remove;
  const { savedSettings: saved, update: updateSettings } = useChartSettings(
    conversation?._id,
    chartId
  );

  const [viewMode, setViewMode] = useState<DemographicsMetric>(
    (saved?.viewMode as DemographicsMetric) ?? "percentage"
  );
  const [showTable, setShowTable] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<string[]>(
    saved?.selectedKeys ?? []
  );

  const { data: audienceFiltersSchema } = useQuery({
    queryKey: ["conversations", "audience", "filters", "schema"],
    queryFn: () => API.getAudienceFiltersSchema(),
  });

  const fromConversation = useDemographicsData({
    conversation: conversation ?? ({} as Conversation),
    enabled:
      externalDemographicsData === undefined &&
      !isHidden &&
      !!conversation?._id,
  });

  const data =
    externalDemographicsData !== undefined
      ? externalDemographicsData
      : fromConversation.data;
  const isLoading = externalDemographicsData !== undefined
    ? false
    : fromConversation.isLoading;
  const isError = externalDemographicsData !== undefined
    ? false
    : fromConversation.isError;

  const chartData = useMemo(() => {
    if (!data) return {};
    return data[demographicType] || {};
  }, [data, demographicType]);

  const chartOrder = useMemo(() => {
    if (!data || !chartData) return undefined;

    const chartDataKeys = Object.keys(chartData);

    if (audienceFiltersSchema && audienceFiltersSchema[demographicType]) {
      const schemaOrder = audienceFiltersSchema[demographicType];
      const filtered = schemaOrder.filter((key) => chartDataKeys.includes(key));
      if (filtered.length > 0) return filtered;
    }

    const fallback = FALLBACK_DEMOGRAPHIC_ORDER[demographicType];
    if (fallback) {
      const filtered = fallback.filter((key) => chartDataKeys.includes(key));
      if (filtered.length > 0) return filtered;
    }

    return chartDataKeys;
  }, [chartData, demographicType, data, audienceFiltersSchema]);

  const filteredChartData = useMemo(() => {
    if (!chartData || isEmpty(chartData)) return {};

    if (selectedKeys.length === 0) {
      return chartData;
    }

    return Object.fromEntries(
      selectedKeys
        .filter((key) => chartData[key])
        .map((key) => [key, chartData[key]])
    );
  }, [chartData, selectedKeys]);

  const chartTitle = useMemo(() => {
    return `${title} for ${audienceLabel}`;
  }, [title, audienceLabel]);

  const chartDescription = useMemo(() => {
    const chartLabel = CHART_TYPE_LABELS[demographicType];
    return `This chart shows the distribution of ${chartLabel} among people interested in ${audienceLabel}.`;
  }, [demographicType, audienceLabel]);

  const tableData = useMemo(() => {
    if (!chartData || isEmpty(chartData)) return [];

    const orderedKeys = chartOrder?.length
      ? chartOrder
      : Object.keys(chartData);
    return orderedKeys.map((key) => ({
      key,
      name: prettyLabel(demographicType, key),
      value: chartData[key].value,
      percentage: chartData[key].percentage,
      overindex: chartData[key].overindex,
    }));
  }, [chartData, chartOrder, demographicType]);

  const labelMapping = useMemo(() => {
    const mapping = DEMOGRAPHIC_LABEL_MAPPING[demographicType];
    return mapping ?? undefined;
  }, [demographicType]);

  const tableHeaders = [
    {
      label: "Name",
      key: "name" as const,
    },
    {
      label: "Value",
      key: "value" as const,
      format: (value: number) => formatMetric(value, "total"),
    },
    {
      label: "Percentage",
      key: "percentage" as const,
      format: (value: number) => formatMetric(value, "percentage"),
    },
    {
      label: "Overindex",
      key: "overindex" as const,
      format: (value: number) => formatMetric(value, "overindex"),
    },
  ];

  const handleViewChange = (metric: DemographicsMetric) => {
    setViewMode(metric);
    updateSettings({ viewMode: metric });
  };

  const handleSelectKeys = (keys: string[]) => {
    setSelectedKeys(keys);
    updateSettings({ selectedKeys: keys });
  };

  const handleClearFilters = () => {
    setSelectedKeys([]);
    updateSettings({ selectedKeys: [] });
  };

  const handleDownloadCSV = () => {
    if (isEmpty(chartData)) return;

    const csvHeaders = ["Name", "Total", "Percentage", "Index"];

    const orderedKeys = chartOrder?.length
      ? chartOrder
      : Object.keys(chartData);
    const csvData = orderedKeys.map((key) => [
      prettyLabel(demographicType, key),
      chartData[key].value,
      chartData[key].percentage,
      chartData[key].overindex,
    ]);

    const chartLabel = CHART_TYPE_LABELS[demographicType];
    downloadCSV(csvHeaders, csvData, `${chartLabel} - ${audienceLabel}`);
  };

  if (isHidden) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="p-4 text-p border border-neutral-400 rounded-md w-full text-center grid place-items-center min-h-[640px]">
        <Loader2 className="animate-spin text-royal" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-4 text-p bg-red-50 border border-red-600 rounded-md w-full text-center grid place-items-center">
        There was an error trying to get your data, please try again or contact
        support.
      </div>
    );
  }

  return (
    <Graph>
      <Graph.Header
        title={chartTitle}
        description={chartDescription}
        onChangeTitle={() => {}}
        onChangeDescription={() => {}}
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
          {selectedKeys.length > 0 && (
            <Graph.ClearFilters onClick={handleClearFilters} />
          )}
          {!showTable && (
            <Graph.SelectMetric
              metric={viewMode}
              metrics={["percentage", "total", "overindex"]}
              onChange={(metric) =>
                handleViewChange(metric as DemographicsMetric)
              }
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
            <TableData
              width={width}
              height={10 * 40 + 80}
              isLoading={false}
              data={tableData}
              headers={tableHeaders}
              selectedKeys={selectedKeys}
              onSelectKeys={handleSelectKeys}
              searchTerm={searchTerm}
              initialSort={saved?.sortBy ? `${saved.sortBy},${saved.sortDir ?? "-1"}` : undefined}
              onSortChange={(s) => {
                if (!s) return;
                const [key, dir] = s.split(",");
                updateSettings({ sortBy: key, sortDir: dir });
              }}
            />
          ) : (
            <div className="flex flex-col py-6 px-4 min-h-[400px] gap-4">
              <div className="flex-1">
                <div className="bg-neutral-600 rounded-2xl py-4 px-4 h-[400px]">
                  {isEmpty(chartData) ? (
                    <div className="w-full h-full grid place-items-center max-w-[340px] mx-auto gap-2 py-16">
                      <CircleOff size={60} className="text-gray-300" />
                      <p className="text-p text-center">
                        No data available for{" "}
                        {(
                          CHART_TYPE_LABELS[demographicType] || demographicType
                        ).toLowerCase()}{" "}
                        in this audience, try changing your keywords.
                      </p>
                    </div>
                  ) : (
                    <div className="h-full">
                      <BarChartComponent
                        data={filteredChartData}
                        labelMapping={labelMapping}
                        metric={viewMode}
                        xAxisLabel={CHART_TYPE_LABELS[demographicType]}
                        order={chartOrder}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        }
      </Graph.Content>
    </Graph>
  );
};

export default memo(SingleDemographicTile);
