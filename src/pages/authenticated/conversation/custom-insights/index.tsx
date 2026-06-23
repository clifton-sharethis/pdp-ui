 import { useIsFetching } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { toast } from "sonner";

import Button from "@/components/Button";
import { ChartDownloadTrackingProvider } from "@/contexts/ChartDownloadTracking";
import { useExportInsightsPptx } from "@/features/insights/hooks/useExportInsightsPptx";
import { useInsightsDownloadTracker } from "@/features/insights/hooks/useInsightsDownloadTracker";
import { useTrackPageView } from "@/features/insights/hooks/useTrackPageView";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { useHiddenInsightChartIds } from "@/hooks/useHiddenInsightChartIds";
import { useIsCurrentAudiencePublicTaxonomy } from "@/hooks/useIsCurrentAudiencePublicTaxonomy";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { DemographicChartType } from "@/models/DemographicsInsightsData";
import { ConversationOutletContext } from "@/pages/authenticated/conversation/layout";
import { useInsightsStore } from "@/stores/use-insights-store";
import { useUserStore } from "@/stores/use-user-store";

import {
  AudienceDefinitionSidePanel,
  AudienceDefinitionToggleButton,
} from "./AudienceDefinitionPanel";
import {
  CATEGORY_CHART_IDS,
  IMPLEMENTED_CHARTS,
  MOCKED_GRAPHS,
  MOCKED_GRAPHS_NO_TRENDS,
} from "./chartConfigs";
import ChartGridItem from "./ChartGridItem";
import DashboardTile from "./DashboardTile";
import EditInsightsPopover from "./EditInsightsPopover";
import SingleDemographicTile from "./SingleDemographicTile";
import { useIsEmptyConversation } from "./useIsEmptyConversation";

const ONE_TIME_INDEX = "one_time";

export const CustomInsights: React.FC = () => {
  // MARK: resources
  const containerRef = useRef<HTMLDivElement>(null);
  const hasTrackedView = useRef(false);
  const { data: conversation } = useCurrentConversation();
  const { isPublicTaxonomy } = useIsCurrentAudiencePublicTaxonomy();
  const featureFlags = useOrganizationFeatureFlags();
  const { data: orgData } = useCurrentOrganization();
  const audienceInsights = orgData?.organization?.audienceInsights;
  const hiddenChartIds = useHiddenInsightChartIds();
  const { onUpdateAudience } = useOutletContext<ConversationOutletContext>();

  // MARK: stores
  const user = useUserStore();
  const exportPptx = useExportInsightsPptx();
  const trackPageView = useTrackPageView();
  const trackDownload = useInsightsDownloadTracker(conversation?._id);
  const initFromConversation = useInsightsStore(
    (state) => state.initFromConversation
  );

  // MARK: state
  const [isAudiencePanelOpen, setIsAudiencePanelOpen] = useState(false);

  // MARK: memos
  const isEmptyConversation = useIsEmptyConversation(
    conversation,
    featureFlags?.predictors
  );

  const allGraphs = useMemo(
    () =>
      conversation?.dataSource?.refreshType === ONE_TIME_INDEX
        ? MOCKED_GRAPHS_NO_TRENDS
        : MOCKED_GRAPHS,
    [conversation?.dataSource?.refreshType]
  );

  const disabledChartIds = useMemo(() => {
    if (!audienceInsights) return new Set<string>();
    const disabled = new Set<string>();
    const flagMap: Record<string, boolean | undefined> = {
      onlineBehavior: audienceInsights.onlineBehavior,
      demographics: audienceInsights.demographics,
      geographics: audienceInsights.geographics,
    };
    for (const [key, enabled] of Object.entries(flagMap)) {
      if (enabled === false && CATEGORY_CHART_IDS[key]) {
        for (const id of CATEGORY_CHART_IDS[key]) {
          disabled.add(id);
        }
      }
    }
    return disabled;
  }, [audienceInsights]);

  const graphsToDisplay = useMemo(
    () =>
      allGraphs.filter(
        (g) =>
          IMPLEMENTED_CHARTS.has(g.id) &&
          !disabledChartIds.has(g.id) &&
          !hiddenChartIds.has(g.id)
      ),
    [allGraphs, disabledChartIds, hiddenChartIds]
  );

  // MARK: queries
  const isFetching = useIsFetching({
    predicate: (query) => query.queryKey[0] === "dashboardData",
  });

  // MARK: effects
  useEffect(
    function initializeInsightsStore() {
      // Wait for org data to load so we know the definitive defaultCharts value
      if (
        conversation &&
        user.currentOrganization?._id &&
        orgData?.organization
      ) {
        initFromConversation(
          conversation,
          user.currentOrganization._id,
          audienceInsights?.defaultCharts
        );
      }
    },
    [
      conversation,
      user.currentOrganization?._id,
      orgData?.organization,
      audienceInsights?.defaultCharts,
      initFromConversation,
    ]
  );

  useEffect(
    function trackCustomInsightsView() {
      // Record one access per page mount. The ref guards against React's
      // double-invoked effects (and re-renders) firing it more than once for
      // the same mount; a genuine remount resets the ref and counts again.
      if (hasTrackedView.current || !conversation?._id) return;
      hasTrackedView.current = true;
      trackPageView({
        eventName: "custom_insights_viewed",
        conversationId: conversation._id,
      });
    },
    [conversation?._id, trackPageView]
  );

  // MARK: handlers
  const handleExportToPPTX = () => {
    if (!containerRef.current || !conversation) {
      toast.error(
        "There was a problem exporting your insights, please contact support."
      );
      return;
    }
    trackDownload("pptx");
    exportPptx(containerRef.current, conversation.name);
  };

  // MARK: render
  if (!conversation || !featureFlags.show_custom_insights) {
    return null;
  }

  return (
    <ChartDownloadTrackingProvider value={trackDownload}>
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
              <EditInsightsPopover
                chartIds={allGraphs
                  .filter((g) => !hiddenChartIds.has(g.id))
                  .map((g) => g.id)}
                audienceInsights={audienceInsights}
              />
            </div>

            <div className="flex items-center gap-2">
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
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-[640px]">
            {graphsToDisplay.map((graph) => (
              <ChartGridItem key={graph.id} chartId={graph.id}>
                {/* Demographics uses a different API endpoint and data structure */}
                {graph.type === "demographics" ? (
                  <SingleDemographicTile
                    conversation={conversation}
                    audienceLabel={conversation.name}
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
    </ChartDownloadTrackingProvider>
  );
};

