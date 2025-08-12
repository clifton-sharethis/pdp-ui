import { CircleOff, Mars, Venus } from "lucide-react";
import { useState } from "react";

import BarChartComponent from "@/components/charts/BarChart";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import { DemographicsGraph } from "@/models/HistoryItem/Graph";

import Graph from "./Graph";
import useEntryDataHandling from "./useEntryDataHandling";

type DemographicsMetric = "percentage" | "total";

type DemographicsAtomProps = {
  historyIndex?: string;
} & DemographicsGraph;

const INCOMES_LABELS = {
  lt_30k: "< $30k",
  "30k_50k": "$30k-$50k",
  "50k_74k": "$50k-$74k",
  "75k_99k": "$75k-$99k",
  "100k_150k": "$100k-$150k",
  gt_150k: "> $150k",
};

const INCOMES_ORDER = [
  "lt_30k",
  "30k_50k",
  "50k_74k",
  "75k_99k",
  "100k_150k",
  "gt_150k",
];

const AGES_LABELS = {
  "18_24": "18-24",
  "25_34": "25-34",
  "35_44": "35-44",
  "45_54": "45-54",
  "55_64": "55-64",
  gt_65: "65+",
};

const AGES_ORDER = ["18_24", "25_34", "35_44", "45_54", "55_64", "gt_65"];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function isEmpty(obj: any) {
  return Object.values(obj).every((v) => typeof v === "undefined");
}

const DemographicsAtom = ({
  data,
  title,
  description,
  historyIndex,
}: DemographicsAtomProps) => {
  const [viewMode, setViewMode] = useState<DemographicsMetric>("percentage");

  const { onChangeTitle, onChangeDescription, isPending } =
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    useEntryDataHandling<DemographicsGraph, any>({
      data,
      historyIndex: historyIndex as string,
      getIterableData: () => [],
    });

  const handleViewChange = (metric: DemographicsMetric) => {
    setViewMode(metric as DemographicsMetric);
  };

  return (
    <Graph isLoading={isPending}>
      <Graph.Header
        title={title || "Demographics"}
        description={description || ""}
        onChangeTitle={onChangeTitle}
        onChangeDescription={onChangeDescription}
      />
      <Graph.Actions className="justify-end">
        <Graph.CapturePNG />
        <Graph.SelectMetric
          metric={viewMode}
          metrics={["percentage", "total"]}
          onChange={(metric) => handleViewChange(metric as DemographicsMetric)}
        />
      </Graph.Actions>
      <Graph.Content>
        {() => (
          <div className="flex flex-col py-6 px-4 min-h-[600px] gap-4">
            <div>
              <h2 className="text-p sb mb-2">Gender</h2>
              <div className="bg-neutral-600 rounded-2xl flex justify-center">
                <div className="flex gap-0 sm:gap-16">
                  <div
                    className="flex items-center justify-center px-4 py-3"
                    style={{ color: "#24013B" }}
                  >
                    <div className="mr-4">
                      <h3 className="text-h2 sb">
                        {viewMode === "percentage"
                          ? `${Math.round((data.genders.male?.percentage || 0) * 100)}%`
                          : formatHumanReadableNumber(
                              data.genders.male?.value || 0
                            )}
                      </h3>
                    </div>
                    <div className="w-14 h-14 grid place-items-center rounded-full">
                      <Mars size={32} />
                    </div>
                    <div className="hidden sm:block">
                      <p className="text-h5">Male</p>
                    </div>
                  </div>
                  <div
                    className="flex items-center justify-center px-4 py-3"
                    style={{ color: "#5F009F" }}
                  >
                    <div className="mr-4">
                      <h3 className="text-h2 sb">
                        {viewMode === "percentage"
                          ? `${Math.round((data.genders.female?.percentage || 0) * 100)}%`
                          : formatHumanReadableNumber(
                              data.genders.female?.value || 0
                            )}
                      </h3>
                    </div>
                    <div className="w-14 h-14 grid place-items-center rounded-full">
                      <Venus size={32} />
                    </div>
                    <div className="hidden sm:block">
                      <p className="text-h5">Female</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex-1 grid grid-cols-1 xl:grid-cols-2 gap-4">
              <div className="flex flex-col">
                <h2 className="text-p sb mb-2">Age Distribution</h2>
                <div className="bg-neutral-600 rounded-2xl py-4 px-4 h-[350px]">
                  {isEmpty(data.ages) ? (
                    <div className="w-full h-full grid place-items-center max-w-[340px] mx-auto gap-2 py-16">
                      <CircleOff size={60} className="text-gray-300" />
                      <p className="text-p text-center">
                        No data available for ages in this audience, try
                        changing your keywords.
                      </p>
                    </div>
                  ) : (
                    <div className="h-full">
                      <BarChartComponent
                        data={data.ages}
                        labelMapping={AGES_LABELS}
                        order={AGES_ORDER}
                        metric={viewMode}
                        xAxisLabel="Age Range"
                      />
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col">
                <h2 className="text-p sb mb-2">Income Distribution</h2>
                <div className="bg-neutral-600 rounded-2xl py-4 px-4 h-[350px]">
                  {isEmpty(data.incomes) ? (
                    <div className="w-full h-full grid place-items-center max-w-[340px] mx-auto gap-2 py-16">
                      <CircleOff size={60} className="text-gray-300" />
                      <p className="text-p text-center">
                        No data available for incomes in this audience, try
                        changing your keywords.
                      </p>
                    </div>
                  ) : (
                    <div className="h-full">
                      <BarChartComponent
                        data={data.incomes}
                        labelMapping={INCOMES_LABELS}
                        order={INCOMES_ORDER}
                        metric={viewMode}
                        xAxisLabel="Income"
                        horizontal={true}
                        margin={{ left: 100 }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </Graph.Content>
    </Graph>
  );
};

export default DemographicsAtom;
