import { GeoChoroplethChart as TGeoChoroplethChart } from "@/contexts/chatbot-conversation/contract/types";
import TopDataInfoPanel, { TopDataInfoPanelItem } from "./TopDataInfoPanel";
import GeoChoroplethChart from "./charts/GeoChoroplethChart";
import { formatValue } from "@/lib/valueFormatters";
import { CircleOff } from "lucide-react";

type GeoDataResults = { compact?: boolean } & TGeoChoroplethChart;

const GeoDataResults = ({ data, compact }: GeoDataResults) => {
  const isEmpty = !data || !data.countries || data.countries.length === 0;

  return (
    <div
      data-ui-size={compact ? "compact" : "expanded"}
      className="flex flex-row max-md:flex-col gap-4 mt-4 relative"
    >
      {isEmpty ? (
        <div className="w-full h-full grid place-items-center max-w-[340px] mx-auto gap-2 py-16">
          <CircleOff size={60} className="text-gray-300" />
          <p className="text-p text-center">
            No data available for this audience, try changing your keywords.
          </p>
        </div>
      ) : (
        <>
          <GeoChoroplethChart
            className="flex-1 ui-expanded:mr-[220px]"
            viewport="50 60 800 500"
            data={data.countries}
            scoreKey="size"
          />
          <TopDataInfoPanel className="ui-expanded:absolute h-[200px] ui-expanded:h-auto top-0 right-0 bottom-0 ui-expanded:w-[220px]">
            {[...data.countries]
              .sort((c1, c2) => (c1.size > c2.size ? 1 : 1))
              .map((countryData) => (
                <TopDataInfoPanelItem
                  key={countryData.id}
                  label={countryData.name}
                  value={formatValue(countryData.size)}
                />
              ))}
          </TopDataInfoPanel>
        </>
      )}
    </div>
  );
};

export default GeoDataResults;
