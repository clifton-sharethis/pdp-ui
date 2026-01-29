import { useIsFetching } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { toast } from "sonner";

import Button from "@/components/Button";
import Toggle from "@/components/Toggle";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { useIsCurrentAudiencePublicTaxonomy } from "@/hooks/useIsCurrentAudiencePublicTaxonomy";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import exportCustomInsights from "@/lib/pptx-export/exportCustomInsights";
import { Conversation } from "@/models/Conversation";
import { DemographicChartType } from "@/models/DemographicsInsightsData";
import { ConversationOutletContext } from "@/pages/authenticated/conversation/layout";
import { useInsightsStore } from "@/stores/use-insights-store";
import { useUserStore } from "@/stores/use-user-store";

import {
  AudienceDefinitionSidePanel,
  AudienceDefinitionToggleButton,
} from "./AudienceDefinitionPanel";
import {
  IMPLEMENTED_CHARTS,
  MOCKED_GRAPHS,
  MOCKED_GRAPHS_NO_TRENDS,
} from "./chartConfigs";
import ChartGridItem from "./ChartGridItem";
import DashboardTile from "./DashboardTile";
import EditInsightsPopover from "./EditInsightsPopover";
import SingleDemographicTile from "./SingleDemographicTile";

const ONE_TIME_INDEX = "one_time";

export const CustomInsights: React.FC = () => {
  // MARK: resources
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: conversation } = useCurrentConversation();
  const { isPublicTaxonomy } = useIsCurrentAudiencePublicTaxonomy();
  const featureFlags = useOrganizationFeatureFlags();
  const { onUpdateAudience } = useOutletContext<ConversationOutletContext>();

  // MARK: state
  const [isAudiencePanelOpen, setIsAudiencePanelOpen] = useState(false);

  // MARK: stores
  const user = useUserStore();
  const initFromConversation = useInsightsStore(
    (state) => state.initFromConversation
  );

  // MARK: queries
  const isFetching = useIsFetching({
    predicate: (query) => query.queryKey[0] === "dashboardData",
  });

  // MARK: memos
  const isEmptyConversation = useMemo(
    () =>
      checkIsKeywordsEmpty(conversation) &&
      checkIsPredictorsEmpty(conversation, featureFlags?.predictors) &&
      checkIsOnlyCountryFilters(conversation),
    [conversation, featureFlags?.predictors]
  );

  const allGraphs = useMemo(
    () =>
      conversation?.dataSource?.refreshType === ONE_TIME_INDEX
        ? MOCKED_GRAPHS_NO_TRENDS
        : MOCKED_GRAPHS,
    [conversation?.dataSource?.refreshType]
  );

  const graphsToDisplay = useMemo(
    () => allGraphs.filter((g) => IMPLEMENTED_CHARTS.has(g.id)),
    [allGraphs]
  );

  // MARK: effects
  useEffect(
    function initializeInsightsStore() {
      if (conversation && user.currentOrganization?._id) {
        initFromConversation(conversation, user.currentOrganization._id);
      }
    },
    [conversation, user.currentOrganization?._id, initFromConversation]
  );

  // MARK: handlers
  const handleExportToPPTX = async () => {
    if (!containerRef.current || !conversation) {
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

  // MARK: render
  if (!conversation) {
    return null;
  }

  return (
    <div className="flex flex-row flex-1 h-full min-h-0">
      <AudienceDefinitionSidePanel
        conversation={conversation}
        onUpdateAudience={onUpdateAudience}
        isOpen={isAudiencePanelOpen}
      />
      <div
        className="flex flex-col flex-1 min-h-0 overflow-auto custom-scrollbar h-full p-4"
        ref={containerRef}
      >
        <div className="flex items-center justify-between mb-4 gap-4">
          <div className="flex items-center gap-2">
            <AudienceDefinitionToggleButton
              isOpen={isAudiencePanelOpen}
              onToggle={() => setIsAudiencePanelOpen(!isAudiencePanelOpen)}
            />
            <EditInsightsPopover chartIds={allGraphs.map((g) => g.id)} />
          </div>

          <div className="flex items-center gap-2">
            <Toggle label="New first" />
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
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {graphsToDisplay.map((graph) => (
            <ChartGridItem key={graph.id} chartId={graph.id}>
              {/* Demographics uses a different API endpoint and data structure */}
              {graph.type === "demographics" ? (
                <SingleDemographicTile
                  conversation={conversation}
                  demographicType={graph.field as DemographicChartType}
                  title={graph.title}
                  description={graph.description}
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
    </div>
  );
};

// MARK: pure functions
function checkIsKeywordsEmpty(conversation: Conversation | undefined) {
  return (
    !conversation?.audience.keywords ||
    conversation.audience.keywords.length === 0
  );
}

function checkIsPredictorsEmpty(
  conversation: Conversation | undefined,
  predictorsEnabled: boolean | undefined
) {
  if (predictorsEnabled !== true) return true;

  return (
    !conversation?.audience.predictors ||
    conversation.audience.predictors.length === 0
  );
}

function checkIsOnlyCountryFilters(conversation: Conversation | undefined) {
  const filters = conversation?.audience?.filters;
  if (!filters) return true;

  // More than one filter key means not only country filters
  if (Object.keys(filters).length > 1) return false;

  // If there's a filter but it's not countries
  if (!filters.countries) return false;

  return true;
}
