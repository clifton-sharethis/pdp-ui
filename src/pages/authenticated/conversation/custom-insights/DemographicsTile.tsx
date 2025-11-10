import { useQuery } from "@tanstack/react-query";
import { CircleOff, Loader2 } from "lucide-react";
import { useState, useMemo } from "react";

import BarChartComponent from "@/components/charts/BarChart";
import Select from "@/components/Select";
import downloadCSV from "@/lib/downloadCSV";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { DemographicChartType } from "@/models/DemographicsInsightsData";

import Graph from "../assistant/atoms/Graph";

interface DemographicsTileProps {
  conversation: Conversation;
  disabled?: boolean;
}

type DemographicsMetric = "percentage" | "total";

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
}: DemographicsTileProps) => {
  const [selectedChartType, setSelectedChartType] =
    useState<DemographicChartType>("ages");
  const [viewMode, setViewMode] = useState<DemographicsMetric>("percentage");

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

  const chartTitle = useMemo(() => {
    const chartLabel = CHART_TYPE_LABELS[selectedChartType];
    return `${chartLabel} Distribution for ${conversation.name}`;
  }, [selectedChartType, conversation.name]);

  const chartDescription = useMemo(() => {
    const chartLabel = CHART_TYPE_LABELS[selectedChartType];
    return `This chart shows the distribution of ${chartLabel} among people interested in ${conversation.name}.`;
  }, [selectedChartType, conversation.name]);

  const handleViewChange = (metric: DemographicsMetric) => {
    setViewMode(metric as DemographicsMetric);
  };

  const handleChartTypeChange = (value: DemographicChartType) => {
    setSelectedChartType(value);
  };

  const handleDownloadCSV = () => {
    if (isEmpty(chartData)) return;

    const csvHeaders = ["Name", "Total", "Percentage"];

    const orderedKeys = chartOrder || Object.keys(chartData);
    const csvData = orderedKeys.map((key) => [
      key,
      chartData[key].value,
      chartData[key].percentage,
    ]);

    const chartLabel = CHART_TYPE_LABELS[selectedChartType];
    downloadCSV(csvHeaders, csvData, `${chartLabel} - ${conversation.name}`);
  };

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
        disabled={disabled}
      />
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
          <Graph.SelectMetric
            metric={viewMode}
            metrics={["percentage", "total"]}
            onChange={(metric) =>
              handleViewChange(metric as DemographicsMetric)
            }
          />
        </div>
      </Graph.Actions>
      <Graph.Content>
        {() => (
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
                      data={chartData}
                      metric={viewMode}
                      xAxisLabel={CHART_TYPE_LABELS[selectedChartType]}
                      order={chartOrder}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Graph.Content>
    </Graph>
  );
};

export default DemographicsTile;
