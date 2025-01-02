import { DemographicsChart } from "@/contexts/chatbot-conversation/contract/types";
import MaleIcon from "@/icons/male.svg";
import FemaleIcon from "@/icons/female.svg";
import BarChartComponent from "./charts/BarChart";
import MetricHighlightCard from "./charts/MetricHighlightCard";
import StackedRatioBarChart from "./charts/StackedRatioBarChart";
import { CircleOff } from "lucide-react";

type DemographicsResults = {
  compact?: boolean;
} & DemographicsChart;

const INCOMES_LABELS = {
  lt30k: "-$30k",
  "30k50k": "$30k - $50k",
  "50k74k": "$50k - $74k",
  "75k99k": "$75k - $99k",
  "100k150k": "$100k - $150k",
  gt150k: "+$150k",
};

const INCOMES_ORDER = [
  "lt30k",
  "30k50k",
  "50k74k",
  "75k99k",
  "100k150k",
  "gt150k",
];

const AGES_LABELS = {
  "18_24": "18 to 24",
  "25_34": "25 to 34",
  "35_44": "35 to 44",
  "45_54": "45 to 54",
  "55_64": "55 to 64",
  gt65: "65+",
};

function isEmpty(obj: any) {
  return Object.values(obj).every((v) => typeof v === "undefined");
}

const DemographicsResults = ({ data, compact }: DemographicsResults) => {
  return (
    <div
      data-ui-size={compact ? "compact" : "expanded"}
      className="ui-compact:space-y-4 grid grid-cols-12 gap-4"
    >
      <div className="md:col-span-12 xl:col-span-6 ui-compact:hidden">
        <p className="text-p pl-2">
          Your audience has a diverse set of interests and passions. Leverage
          these segments in your marketing plan to not only expand your
          campaign´s scale and reach, but also reach ideal consumers in new and
          strategic ways.
        </p>
      </div>
      <div className="md:col-span-6 ui-compact:!col-span-6 xl:col-span-3">
        <MetricHighlightCard
          icon={FemaleIcon}
          value={`${Math.round((data.genders.female?.percentage || 0) * 100)}%`}
          label="Female"
          className="text-royal"
        />
      </div>
      <div className="md:col-span-6 ui-compact:!col-span-6 xl:col-span-3">
        <MetricHighlightCard
          icon={MaleIcon}
          value={`${Math.round((data.genders.male?.percentage || 0) * 100)}%`}
          label="Male"
          className="text-mint"
        />
      </div>
      <div className="md:col-span-12 ui-compact:!col-span-12 xl:col-span-8 ">
        <h2 className="text-p sb text-center mb-4">User&apos;s Income</h2>
        {isEmpty(data.incomes) ? (
          <div className="w-full h-full grid place-items-center max-w-[340px] mx-auto gap-2 py-16">
            <CircleOff size={60} className="text-gray-300" />
            <p className="text-p text-center">
              No data available for incomes in this audience, try changing your
              keywords.
            </p>
          </div>
        ) : (
          <BarChartComponent
            data={data.incomes}
            labelMapping={INCOMES_LABELS}
            order={INCOMES_ORDER}
          />
        )}
      </div>
      <div className="md:col-span-12 ui-compact:!col-span-12 xl:col-span-4 bg-neutral-600 rounded-2xl py-4 px-4">
        <h2 className="text-p sb text-center mb-4">Age distribution</h2>
        {isEmpty(data.ages) ? (
          <div className="w-full h-full grid place-items-center max-w-[340px] mx-auto gap-2 py-16">
            <CircleOff size={60} className="text-gray-300" />
            <p className="text-p text-center">
              No data available for ages in this audience, try changing your
              keywords.
            </p>
          </div>
        ) : (
          <StackedRatioBarChart data={data.ages} labelMapping={AGES_LABELS} />
        )}
      </div>
    </div>
  );
};

export default DemographicsResults;
