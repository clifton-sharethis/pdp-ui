import { CircleOff } from "lucide-react";
import { useState } from "react";

import BarChartComponent from "@/components/charts/BarChart";
import MetricHighlightCard from "@/components/charts/MetricHighlightCard";
import FemaleIcon from "@/components/FemaleIcon";
import MaleIcon from "@/components/MaleIcon";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import { DemographicsGraph } from "@/models/HistoryItem/Graph";

import Graph from "./Graph";
import useEntryDataHandling from "./useEntryDataHandling";

type DemographicsMetric = "percentage" | "total";

type DemographicsAtomProps = {
  historyIndex?: string;
} & DemographicsGraph;

const INCOMES_LABELS = {
  lt_30k: "Less than $30k",
  "30k_50k": "$30k - $50k",
  "50k_74k": "$50k - $74k",
  "75k_99k": "$75k - $99k",
  "100k_150k": "$100k - $150k",
  gt_150k: "More than $150k",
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
  "18_24": "18 to 24",
  "25_34": "25 to 34",
  "35_44": "35 to 44",
  "45_54": "45 to 54",
  "55_64": "55 to 64",
  gt65: "65+",
};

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
          <div className="grid grid-cols-12 gap-4 py-6 px-4">
            <div className="col-span-12">
              <h2 className="text-p sb mb-2">Gender</h2>
              <div className="bg-neutral-600 rounded-2xl flex">
                <div className="flex-1">
                  <MetricHighlightCard
                    icon={<FemaleIcon />}
                    value={
                      viewMode === "percentage"
                        ? `${Math.round((data.genders.female?.percentage || 0) * 100)}%`
                        : formatHumanReadableNumber(data.genders.female?.value || 0)
                    }
                    label="Female"
                    className="text-royal bg-transparent rounded-none"
                  />
                </div>
                <div className="flex-1">
                  <MetricHighlightCard
                    icon={<MaleIcon />}
                    value={
                      viewMode === "percentage"
                        ? `${Math.round((data.genders.male?.percentage || 0) * 100)}%`
                        : formatHumanReadableNumber(data.genders.male?.value || 0)
                    }
                    label="Male"
                    className="text-mint bg-transparent rounded-none"
                  />
                </div>
              </div>
            </div>
            <div className="col-span-12 xl:col-span-6">
              <h2 className="text-p sb mb-2">Age distribution</h2>
              <div className="bg-neutral-600 rounded-2xl py-4 px-4">
                {isEmpty(data.ages) ? (
                  <div className="w-full h-full grid place-items-center max-w-[340px] mx-auto gap-2 py-16">
                    <CircleOff size={60} className="text-gray-300" />
                    <p className="text-p text-center">
                      No data available for ages in this audience, try changing
                      your keywords.
                    </p>
                  </div>
                ) : (
                  <BarChartComponent
                    data={data.ages}
                    labelMapping={AGES_LABELS}
                    metric={viewMode}
                    xAxisLabel="Age Range"
                  />
                )}
              </div>
            </div>
            <div className="col-span-12 xl:col-span-6">
              <h2 className="text-p sb mb-2">User&apos;s Income</h2>
              <div className="bg-neutral-600 rounded-2xl py-4 px-4">
                {isEmpty(data.incomes) ? (
                  <div className="w-full h-full grid place-items-center max-w-[340px] mx-auto gap-2 py-16">
                    <CircleOff size={60} className="text-gray-300" />
                    <p className="text-p text-center">
                      No data available for incomes in this audience, try changing
                      your keywords.
                    </p>
                  </div>
                ) : (
                  <BarChartComponent
                    data={data.incomes}
                    labelMapping={INCOMES_LABELS}
                    order={INCOMES_ORDER}
                    metric={viewMode}
                    xAxisLabel="Income"
                    horizontal={true}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </Graph.Content>
    </Graph>
  );
};

export default DemographicsAtom;
