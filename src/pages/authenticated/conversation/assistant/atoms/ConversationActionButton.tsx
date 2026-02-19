import { HelpCircle } from "lucide-react";
import { useMemo } from "react";

import Button from "@/components/ui/ShadcnButton";
import StyledTooltip from "@/components/ui/StyledTooltip";
import { useButtonTooltip } from "@/hooks/useButtonTooltip";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import {
  ActionDefinition,
  ActionName,
  ActionNameIcons,
  ActionNameLabels,
} from "@/models/HistoryItem/Common";

export interface ConversationActionButtonProps {
  action: ActionDefinition;
  onActionClick?: (action: ActionDefinition) => void;
  onApplyClick?: (action: ActionDefinition) => void;
  loading?: boolean;
  applyLoading?: boolean;
  disabled?: boolean;
}

// Base actions that are always supported
const BASE_SUPPORTED_ACTIONS: ActionName[] = ["set_keywords", "set_filters"];

const ConversationActionButton = ({
  action,
  onActionClick,
  onApplyClick,
  loading = false,
  applyLoading = false,
  disabled = false,
}: ConversationActionButtonProps) => {
  const featureFlags = useOrganizationFeatureFlags();
  const { data: organizationData } = useCurrentOrganization();
  const tooltip = useButtonTooltip({ disabled, loading: loading || applyLoading });

  // Actions that currently have handlers implemented
  const SUPPORTED_ACTIONS: ActionName[] = useMemo(() => {
    const actions = [...BASE_SUPPORTED_ACTIONS];

    // Only add predictors if feature flag is enabled
    if (featureFlags?.predictors === true) {
      actions.push("set_predictors");
    }

    // Only add set_data_source if there are multiple datasources available
    if (
      organizationData?.organization?.dataSources &&
      organizationData.organization.dataSources.length > 1
    ) {
      actions.push("set_data_source");
    }

    // Only add clone_taxonomy_audience if taxonomies are enabled
    if (organizationData?.organization?.taxonomyFeatures?.enabled === true) {
      actions.push("clone_taxonomy_audience");
    }

    if (featureFlags?.["keyword_autoscale"] === true) {
      actions.push("autoscale_audience");
    }

    actions.push("apply_model")

    actions.push("show_insights");
    actions.push("deliver_audience");

    return actions;
  }, [
    featureFlags?.predictors,
    featureFlags?.["keyword_autoscale"],
    organizationData?.organization?.dataSources,
    organizationData?.organization?.taxonomyFeatures?.enabled,
  ]);

  const Icon = ActionNameIcons[action.name] || HelpCircle;
  const label = ActionNameLabels[action.name] || "Unknown Action";
  const isSupported = SUPPORTED_ACTIONS.includes(action.name);

  const description = isSupported
    ? action.description
    : `${action.description} (Coming soon)`;

  const handleExpandClick = () => {
    if (isSupported) {
      tooltip.onButtonClick();
      onActionClick?.(action);
    }
  };

  const handleApplyClick = () => {
    if (isSupported) {
      tooltip.onButtonClick();
      onApplyClick?.(action);
    }
  };

  const isDisabled = disabled || loading || applyLoading || !isSupported;

  const supportsAutoApply =
    action.name === "set_keywords" ||
    action.name === "set_filters" ||
    action.name === "set_predictors";

  return (
    <StyledTooltip
      open={tooltip.open}
      onOpenChange={tooltip.onOpenChange}
      trigger={
        supportsAutoApply ? (
          <div className="inline-flex">
            <Button
              className="flex items-center gap-1.5 pr-2.5 py-3.5 rounded-l-full rounded-r-none"
              size="sm"
              onClick={handleApplyClick}
              disabled={isDisabled}
              loading={applyLoading}
            >
              <Icon size={14} />
              {label}
            </Button>
            <Button
              className="flex items-center gap-1.5 px-2.5 py-3.5 rounded-r-full rounded-l-none border-l border-royal-50"
              size="sm"
              onClick={handleExpandClick}
              disabled={isDisabled}
              loading={loading}
            >
              Manage
            </Button>
          </div>
        ) : (
          <Button
            className="flex items-center gap-1.5 pr-3 py-3.5"
            size="sm"
            onClick={handleExpandClick}
            disabled={isDisabled}
            loading={loading}
          >
            <Icon size={14} />
            {label}
          </Button>
        )
      }
    >
      {description}
    </StyledTooltip>
  );
};

export default ConversationActionButton;
