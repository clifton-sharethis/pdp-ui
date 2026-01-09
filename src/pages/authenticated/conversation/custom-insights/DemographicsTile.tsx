import { useQuery } from "@tanstack/react-query";
import { CircleOff, Loader2 } from "lucide-react";
import { useState, useMemo } from "react";

import BarChartComponent from "@/components/charts/BarChart";
import TableData from "@/components/charts/TableData";
import Select from "@/components/Select";
import { useChartState } from "@/hooks/useChartState";
import downloadCSV from "@/lib/downloadCSV";
import formatMetric from "@/lib/formatMetric";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { DemographicChartType } from "@/models/DemographicsInsightsData";

import Graph from "../assistant/atoms/Graph";

interface DemographicsTileProps {
  conversation: Conversation;
  disabled?: boolean;
  chartId: string;
  detailView?: boolean;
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

const HORIZONTAL_CHART_TYPES: DemographicChartType[] = [
  // "dwelling_types",
  // "education",
  // "home_owner",
  // "incomes",
  // "net_worths",
  // "occupation_categories",
];

const HORIZONTAL_CHART_MARGINS: Partial<
  Record<DemographicChartType, { left: number }>
> = {
  dwelling_types: { left: 220 },
  education: { left: 220 },
  home_owner: { left: 170 },
  incomes: { left: 150 },
  net_worths: { left: 150 },
  occupation_categories: { left: 160 },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function isEmpty(obj: any) {
  if (!obj) return true;
  return Object.values(obj).every((v) => typeof v === "undefined");
}

const demographicTypeOptions: Array<{
  label: string;
  value: DemographicChartType;
}> = [
  { label: "Age", value: "ages" },
  { label: "Dwelling Type", value: "dwelling_types" },
  { label: "Education", value: "education" },
  { label: "Gender", value: "genders" },
  { label: "Home Ownership", value: "home_owner" },
  { label: "Household Income", value: "household_incomes" },
  { label: "Income", value: "incomes" },
  { label: "Marital Status", value: "marital_statuses" },
  { label: "Net Worth", value: "net_worths" },
  { label: "Occupation", value: "occupation_categories" },
  { label: "Political Party", value: "political_parties" },
];

const DemographicsTile = ({
  conversation,
  disabled = false,
  chartId,
  detailView = false,
}: DemographicsTileProps) => {
  const { isFavorited, isHidden, toggleFavorite, remove } =
    useChartState(chartId);

  const [selectedChartType, setSelectedChartType] =
    useState<DemographicChartType>("ages");
  const [viewMode, setViewMode] = useState<DemographicsMetric>("percentage");
  const [showTable, setShowTable] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  const { data: audienceFiltersSchema } = useQuery({
    queryKey: ["conversations", "audience", "filters", "schema"],
    queryFn: () => API.getAudienceFiltersSchema(),
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: [
      "dashboardData",
      "demographics",
      conversation._id,
      conversation?.audience.keywords,
      conversation?.audience.countries,
      conversation?.dataSource,
      conversation?.name,
      conversation?.updatedAt,
    ],
    queryFn: async () => {
      const response = await API.getDemographics(conversation._id);
      return response;
    },
    enabled: !!conversation._id && !!conversation?.audience,
    refetchOnWindowFocus: false,
  });

  const chartData = useMemo(() => {
    if (!data) return {};
    return data[selectedChartType] || {};
  }, [data, selectedChartType]);

  const chartOrder = useMemo(() => {
    if (!data || !chartData) return undefined;

    const chartDataKeys = Object.keys(chartData);

    if (audienceFiltersSchema && audienceFiltersSchema[selectedChartType]) {
      const schemaOrder = audienceFiltersSchema[selectedChartType];

      return schemaOrder.filter((key) => chartDataKeys.includes(key));
    }

    // Fallback: return keys in the order they appear in chartData
    return chartDataKeys;
  }, [chartData, selectedChartType, data, audienceFiltersSchema]);

  const filteredChartData = useMemo(() => {
    if (!chartData || isEmpty(chartData)) return {};

    if (selectedKeys.length === 0) {
      return chartData;
    }

    // If items are selected, show only selected items
    return Object.fromEntries(
      selectedKeys
        .filter((key) => chartData[key])
        .map((key) => [key, chartData[key]])
    );
  }, [chartData, selectedKeys]);

  const chartTitle = useMemo(() => {
    const chartLabel = CHART_TYPE_LABELS[selectedChartType];
    return `${chartLabel} Distribution for ${conversation.name}`;
  }, [selectedChartType, conversation.name]);

  const chartDescription = useMemo(() => {
    const chartLabel = CHART_TYPE_LABELS[selectedChartType];
    return `This chart shows the distribution of ${chartLabel} among people interested in ${conversation.name}.`;
  }, [selectedChartType, conversation.name]);

  const tableData = useMemo(() => {
    if (!chartData || isEmpty(chartData)) return [];

    const orderedKeys = chartOrder || Object.keys(chartData);
    return orderedKeys.map((key) => ({
      key,
      name: key,
      value: chartData[key].value,
      percentage: chartData[key].percentage,
      overindex: chartData[key].overindex,
    }));
  }, [chartData, chartOrder]);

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
    setViewMode(metric as DemographicsMetric);
  };

  const handleChartTypeChange = (value: DemographicChartType) => {
    setSelectedChartType(value);
    setSelectedKeys([]);
  };

  const handleSelectKeys = (keys: string[]) => {
    setSelectedKeys(keys);
  };

  const handleClearFilters = () => {
    setSelectedKeys([]);
  };

  const handleDownloadCSV = () => {
    if (isEmpty(chartData)) return;

    const csvHeaders = ["Name", "Total", "Percentage", "Index"];

    const orderedKeys = chartOrder || Object.keys(chartData);
    const csvData = orderedKeys.map((key) => [
      key,
      chartData[key].value,
      chartData[key].percentage,
      chartData[key].overindex,
    ]);

    const chartLabel = CHART_TYPE_LABELS[selectedChartType];
    downloadCSV(csvHeaders, csvData, `${chartLabel} - ${conversation.name}`);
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
        isFavorited={isFavorited}
        onToggleFavorite={detailView ? undefined : toggleFavorite}
        onRemove={detailView ? undefined : remove}
      />
      {detailView && (
        <Graph.Actions className="justify-between">
          <div className="flex gap-2 items-center">
            <div className="flex-0 w-[240px]">
              <Select
                withContainer
                value={demographicTypeOptions.find(
                  (opt) => opt.value === selectedChartType
                )}
                onChange={(option: { value: DemographicChartType }) =>
                  handleChartTypeChange(option.value)
                }
                options={demographicTypeOptions}
                className="border border-neutral-400 rounded-md bg-white"
              />
            </div>
          </div>
          <div className="flex gap-2 items-center">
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
          </div>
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
                          CHART_TYPE_LABELS[selectedChartType] ||
                          selectedChartType
                        ).toLowerCase()}{" "}
                        in this audience, try changing your keywords.
                      </p>
                    </div>
                  ) : (
                    <div className="h-full">
                      <BarChartComponent
                        data={filteredChartData}
                        metric={viewMode}
                        xAxisLabel={CHART_TYPE_LABELS[selectedChartType]}
                        order={chartOrder}
                        horizontal={HORIZONTAL_CHART_TYPES.includes(
                          selectedChartType
                        )}
                        margin={HORIZONTAL_CHART_MARGINS[selectedChartType]}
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

export default DemographicsTile;
