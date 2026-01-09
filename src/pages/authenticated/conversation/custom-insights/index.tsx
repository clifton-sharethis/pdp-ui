import { Transition } from "@headlessui/react";
import { useIsFetching } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

import Button from "@/components/Button";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { useIsCurrentAudiencePublicTaxonomy } from "@/hooks/useIsCurrentAudiencePublicTaxonomy";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import exportCustomInsights from "@/lib/pptx-export/exportCustomInsights";
import { useUserStore } from "@/stores/use-user-store";

import { MOCKED_GRAPHS, MOCKED_GRAPHS_NO_TRENDS } from "./chartConfigs";
import ChartGridItem from "./ChartGridItem";
import DashboardTile from "./DashboardTile";
import DemographicsTile from "./DemographicsTile";
import EditInsightsPopover from "./EditInsightsPopover";

const ONE_TIME_INDEX = "one_time";

export const CustomInsights: React.FC = () => {
  const user = useUserStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: conversation } = useCurrentConversation();
  const { isPublicTaxonomy } = useIsCurrentAudiencePublicTaxonomy();
  const featureFlags = useOrganizationFeatureFlags();

  const isFetching = useIsFetching({
    predicate: (query) => query.queryKey[0] === "dashboardData",
  });

  if (!conversation) {
    return null;
  }

  // TODO: Make this more scalable
  const handleExportToPPTX = async () => {
    if (!containerRef.current) {
      toast.error(
        "There was a problem exporting your insights, please contact support."
      );
      return;
    }

    exportCustomInsights(containerRef.current, {
      conversationName: conversation.name,
      userName: user.name,
      email: user.email,
      orgName: user.currentOrganization?.name || "",
    });
  };

  const checkIsKeywordsEmpty = () => {
    if (
      !conversation.audience.keywords ||
      conversation.audience.keywords.length === 0
    ) {
      return true;
    }

    return false;
  };

  const checkIsPredictorsEmpty = () => {
    if (featureFlags?.predictors === true) {
      if (
        !conversation.audience.predictors ||
        conversation.audience.predictors.length === 0
      ) {
        return true;
      }
      return false;
    }
    return true;
  };

  const isOnlyCountryFilters = () => {
    // check if filters have more thant one key
    if (
      conversation?.audience?.filters &&
      Object.keys(conversation?.audience?.filters).length > 1
    ) {
      return false;
    }
    // check if filters has country key
    if (
      conversation?.audience?.filters &&
      !conversation?.audience?.filters?.countries
    ) {
      return false;
    }

    return true;
  };

  const isEmptyConversation =
    checkIsKeywordsEmpty() &&
    checkIsPredictorsEmpty() &&
    isOnlyCountryFilters();

  const graphsToDisplay =
    conversation?.dataSource?.refreshType === ONE_TIME_INDEX
      ? MOCKED_GRAPHS_NO_TRENDS
      : MOCKED_GRAPHS;

  return (
    <div
      className="flex flex-col flex-1 min-h-0 overflow-auto custom-scrollbar h-full p-4"
      ref={containerRef}
    >
      <div className="flex justify-end fixed bottom-16 right-4 z-20 sm:absolute sm:right-6 sm:top-0 max-h-[49px] h-[49px] items-center overflow-hidden gap-2">
        <Transition
          appear
          show
          enter="transition-all duration-300 origin-bottom"
          enterFrom="translate-y-full opacity-0 scale-75"
          enterTo="translate-y-0 opacity-100 scale-100"
          leave="transition-all duration-300 origin-bottom"
          leaveFrom="translate-y-0 opacity-100 scale-100"
          leaveTo="translate-y-full opacity-0 scale-75"
        >
          <EditInsightsPopover chartIds={graphsToDisplay.map((g) => g.id)} />
        </Transition>
        <Transition
          appear
          show
          enter="transition-all duration-300 origin-bottom"
          enterFrom="translate-y-full opacity-0 scale-75"
          enterTo="translate-y-0 opacity-100 scale-100"
          leave="transition-all duration-300 origin-bottom"
          leaveFrom="translate-y-0 opacity-100 scale-100"
          leaveTo="translate-y-full opacity-0 scale-75"
        >
          <Button
            preset="gray"
            onClick={handleExportToPPTX}
            className="gap-2 border border-gray-300 bg-white max-sm:h-12 max-sm:w-12 max-sm:p-0"
            disabled={!!isFetching}
            data-testid="download-pptx"
          >
            {isFetching ? (
              <Loader2 size={24} className="animate-spin" />
            ) : (
              <Download size={24} />
            )}
            <span className="max-lg:hidden">Export to PPTX</span>
          </Button>
        </Transition>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {graphsToDisplay.map((graph) => (
          <ChartGridItem key={graph.id} chartId={graph.id}>
            {/* Demographics uses a different API endpoint and data structure */}
            {graph.type === "demographics" ? (
              <DemographicsTile
                conversation={conversation}
                disabled={isPublicTaxonomy}
                chartId={graph.id}
              />
            ) : (
              <DashboardTile
                field={graph.field}
                metric={graph.metric}
                type={graph.type}
                title={graph.title}
                description={graph.description}
                conversation={conversation}
                isEmptyConversation={isEmptyConversation}
                disabled={isPublicTaxonomy}
                chartId={graph.id}
              />
            )}
          </ChartGridItem>
        ))}
      </div>
    </div>
  );
};
