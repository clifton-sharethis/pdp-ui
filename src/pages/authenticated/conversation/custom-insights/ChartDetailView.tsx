import { ArrowLeft, Save } from "lucide-react";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import Button from "@/components/Button";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { useIsCurrentAudiencePublicTaxonomy } from "@/hooks/useIsCurrentAudiencePublicTaxonomy";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { DemographicChartType } from "@/models/DemographicsInsightsData";
import { useInsightsStore } from "@/stores/use-insights-store";
import { useUserStore } from "@/stores/use-user-store";

import {
  IMPLEMENTED_CHARTS,
  MOCKED_GRAPHS,
  MOCKED_GRAPHS_NO_TRENDS,
} from "./chartConfigs";
import DashboardTile from "./DashboardTile";
import SingleDemographicTile from "./SingleDemographicTile";

const ONE_TIME_INDEX = "one_time";

export function ChartDetailView() {
  const { chartId } = useParams<{ chartId: string }>();
  const navigate = useNavigate();
  const { data: conversation } = useCurrentConversation();
  const { isPublicTaxonomy } = useIsCurrentAudiencePublicTaxonomy();
  const featureFlags = useOrganizationFeatureFlags();
  const { isDirty, saveChartSettings, clearDraftSettings, initFromConversation } = useInsightsStore();
  const confirm = useConfirmDialog();
  const user = useUserStore();
  const { data: orgData } = useCurrentOrganization();
  const audienceInsights = orgData?.organization?.audienceInsights;

  useEffect(
    function initializeInsightsStore() {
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

  const handleSaveSettings = () => {
    saveChartSettings();
    toast.success("Chart settings saved.");
  };

  const handleBack = () => {
    if (isDirty()) {
      confirm({
        title: "Unsaved changes",
        description:
          "You have unsaved changes. Are you sure you want to discard them?",
        onConfirm: () => {
          clearDraftSettings();
          navigate(-1);
        },
      });
    } else {
      navigate(-1);
    }
  };

  if (!conversation || !chartId || !featureFlags.show_custom_insights) {
    return null;
  }

  const allGraphs =
    conversation?.dataSource?.refreshType === ONE_TIME_INDEX
      ? MOCKED_GRAPHS_NO_TRENDS
      : MOCKED_GRAPHS;

  const chartConfig = allGraphs.find(
    (g) => g.id === chartId && IMPLEMENTED_CHARTS.has(g.id)
  );

  if (!chartConfig) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8">
        <p className="text-p text-neutral-500">Chart not found</p>
        <button
          onClick={() => navigate(-1)}
          className="mt-4 text-royal hover:underline"
        >
          Go back to Insights
        </button>
      </div>
    );
  }

  const checkIsKeywordsEmpty = () => {
    if (
      !conversation.audience.keywords ||
      conversation.audience.keywords.length === 0
    ) {
      return true;
    }

    return false;
  };

  const checkIsModelsEmpty = () => {
    if (
      !conversation.audience.models ||
      conversation.audience.models?.length === 0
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
    // check if filters have more than one key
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
    checkIsModelsEmpty() &&
    isOnlyCountryFilters();

  return (
    <div className="flex flex-col h-full overflow-auto custom-scrollbar">
      {/* Header */}
      <div className="bg-white p-4 pb-0 sticky top-0 z-10 flex items-center justify-between">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 text-royal hover:text-royal-dark group"
        >
          <ArrowLeft
            size={20}
            className="group-hover:-translate-x-1 transition-transform"
          />
          <span>Back to Insights</span>
        </button>
        <Button
          preset="royal"
          onClick={handleSaveSettings}
          className="gap-2"
          disabled={!isDirty()}
          data-testid="save-settings"
        >
          <Save size={20} />
          <span>Save</span>
        </Button>
      </div>

      {/* Chart content */}
      <div className="flex-1 p-4">
        <div className="max-w-7xl mx-auto">
          {chartConfig.type === "demographics" ? (
            <SingleDemographicTile
              conversation={conversation}
              demographicType={chartConfig.field as DemographicChartType}
              title={chartConfig.title}
              description={chartConfig.description}
              disabled={isPublicTaxonomy}
              chartId={chartConfig.id}
              detailView={true}
            />
          ) : (
            <DashboardTile
              field={chartConfig.field}
              metric={chartConfig.metric}
              type={chartConfig.type}
              title={chartConfig.title}
              description={chartConfig.description}
              conversation={conversation}
              isEmptyConversation={isEmptyConversation}
              disabled={isPublicTaxonomy}
              chartId={chartConfig.id}
              detailView={true}
            />
          )}
        </div>
      </div>
    </div>
  );
}
