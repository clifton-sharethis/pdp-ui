import { Loader2, MessagesSquare, Users } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/components/Badge";
import ConversationChatUI from "@/components/ConversationChatUI";
import DataSourceMergeSuggestions from "@/components/DataSourceMergeSuggestions";
import FilterMergeSuggestions from "@/components/FilterMergeSuggestions";
import KeywordMergeSuggestions from "@/components/KeywordMergeSuggestions";
import Modal from "@/components/Modal";
import PredictorMergeSuggestions from "@/components/PredictorMergeSuggestions";
import TaxonomyAudienceMergeSuggestions from "@/components/TaxonomyAudienceMergeSuggestions";
import Button from "@/components/ui/ShadcnButton";
import { useConversationUIStore } from "@/contexts/Conversation";
import useAudienceSize from "@/hooks/useAudienceSize";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useProjectedAudienceSize from "@/hooks/useProjectedAudienceSize";
import { snakeCaseToCamelCase } from "@/lib/caseUtils";
import { prettifyKeyword } from "@/lib/keywordUtils";
import { transformPredictorAttribute } from "@/lib/predictors";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import {
  ActionDefinition,
  ActionDelta,
  ActionNameLabels,
  Suggestion,
} from "@/models/HistoryItem/Common";

export interface ConversationActionModalProps {
  className?: string;
  wrapperClassName?: string;
  contentClassName?: string;
  action: ActionDefinition | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onApply?: (
    actionId: string,
    delta?: ActionDelta,
    sourceConversationId?: string,
    dataSourceId?: string
  ) => void;
}

/**
 * A modal component for reviewing and applying actions suggested by the chat assistant.
 * Features a split-view layout: the left pane shows a preview of suggested changes (keywords, filters, or predictors)
 * with the ability to selectively accept or reject individual items, while the right pane displays the conversation
 * thread where users can continue chatting to refine the suggestions.
 */
const ConversationActionModal: React.FC<ConversationActionModalProps> = ({
  action,
  open,
  onOpenChange = () => {},
  onApply = () => {},
}) => {
  // MARK: resources
  const hasInitialized = useRef(false);

  // MARK: stores
  const { resetStreamedMessage } = useConversationUIStore();

  // MARK: state
  const [delta, setDelta] = useState<ActionDelta>({});
  const [sourceConversationId, setSourceConversationId] = useState<
    string | undefined
  >();
  const [dataSourceId, setDataSourceId] = useState<string | undefined>();

  // MARK: memos
  const hasChanges = useMemo(() => {
    return (
      hasEntries(delta.additions) ||
      hasEntries(delta.removals) ||
      !!sourceConversationId ||
      !!dataSourceId
    );
  }, [delta.additions, delta.removals, sourceConversationId, dataSourceId]);

  const isKeywords = useMemo(
    () => action?.name === "set_keywords",
    [action?.name]
  );

  const isFilters = useMemo(
    () => action?.name === "set_filters",
    [action?.name]
  );

  const isPredictors = useMemo(
    () => action?.name === "set_predictors",
    [action?.name]
  );

  const isDataSource = useMemo(
    () => action?.name === "set_data_source",
    [action?.name]
  );

  const isCloneTaxonomyAudience = useMemo(
    () => action?.name === "clone_taxonomy_audience",
    [action?.name]
  );

  const showProjectedSize = isKeywords || isFilters || isPredictors;

  // MARK: queries
  const { data: conversation } = useCurrentConversation();

  const { size: currentAudienceSize } = useAudienceSize({
    requireHistory: false,
    showToast: false,
  });

  const { projectedSize, isCalculating: isCalculatingSize } =
    useProjectedAudienceSize(conversation, action?.name, delta);

  // MARK: derived memos
  const suggestionsDelta = useMemo((): ActionDelta => {
    if (!action || !conversation) return {};

    // Convert thread name to camelCase to match the key in conversation.suggestions
    const threadKey = snakeCaseToCamelCase(action.thread);
    const threadSuggestions = conversation.suggestions?.[threadKey];

    if (!threadSuggestions) return {};

    return {
      additions: threadSuggestions.additions,
      removals: threadSuggestions.removals,
    };
  }, [action, conversation]);

  const hasManualEdits = useMemo(() => {
    return (
      JSON.stringify(delta.additions) !==
        JSON.stringify(suggestionsDelta.additions) ||
      JSON.stringify(delta.removals) !==
        JSON.stringify(suggestionsDelta.removals)
    );
  }, [
    delta.additions,
    delta.removals,
    suggestionsDelta.additions,
    suggestionsDelta.removals,
  ]);

  // MARK: effects
  useEffect(
    function syncDeltaWithBackendSuggestions() {
      if (open) {
        setDelta(suggestionsDelta);
        // Only reset streamed message on initial open, not on every conversation update
        if (!hasInitialized.current) {
          resetStreamedMessage();
          hasInitialized.current = true;
        }
      } else {
        // Reset flag when modal closes
        hasInitialized.current = false;
      }
    },
    [suggestionsDelta, open, resetStreamedMessage]
  );

  // MARK: handlers
  function handleOpenChange(newOpen: boolean) {
    onOpenChange(newOpen);

    // Clear state on close
    if (!newOpen) {
      setDelta({});
      setSourceConversationId(undefined);
      setDataSourceId(undefined);
    }
  }

  function handleCancel() {
    handleOpenChange(false);
  }

  function handleApply() {
    if (action) {
      // Only send delta if user made manual edits to the suggestions
      const deltaToApply = hasManualEdits ? delta : undefined;
      onApply(
        action.actionId,
        deltaToApply,
        sourceConversationId,
        dataSourceId
      );
      handleOpenChange(false);
    }
  }

  function handleDeltaChange(newDelta: ActionDelta) {
    setDelta(newDelta);
  }

  function handleTaxonomyAudienceSelect(conversationId: string | undefined) {
    setSourceConversationId(conversationId);
  }

  function handleDataSourceSelect(dsId: string | undefined) {
    setDataSourceId(dsId);
  }

  if (!action || !conversation) return null;

  const title = ActionNameLabels[action.name];

  // MARK: render
  return (
    <Modal
      wrapperClassName="max-w-6xl sm:h-[calc(100vh-2rem)] sm:my-4 sm:max-h-none"
      contentClassName="p-0"
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      description={action.description}
      titleAppend={
        <div className="ml-2 flex flex-row gap-2 items-center">
          <Badge variant="gray" className="font-normal gap-1">
            <Users size={12} />
            Current:
            <span className="font-medium">
              {formatHumanReadableNumber(currentAudienceSize?.value || 0)}
            </span>
          </Badge>
          {showProjectedSize && (
            <Badge variant="gray" className="font-normal gap-1">
              <Users size={12} />
              Projected:
              <span className="font-medium">
                {isCalculatingSize ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  formatHumanReadableNumber(projectedSize)
                )}
              </span>
            </Badge>
          )}
        </div>
      }
    >
      <div className="flex flex-row sm:flex-row h-full overflow-hidden">
        {/* Left Column - Merge Suggestions */}
        <div className="flex-1 border-r flex flex-col overflow-hidden">
          <div className="flex-1 p-0 overflow-y-auto overflow-x-hidden">
            {isKeywords && (
              <KeywordMergeSuggestions
                thread={action.thread}
                currentKeywords={conversation.audience?.keywords}
                originalDelta={suggestionsDelta}
                delta={delta}
                onDeltaChange={handleDeltaChange}
                prettifier={prettifyKeyword}
              />
            )}

            {isFilters && (
              <FilterMergeSuggestions
                thread={action.thread}
                currentFilters={conversation.audience?.filters}
                originalDelta={suggestionsDelta}
                delta={delta}
                onDeltaChange={handleDeltaChange}
              />
            )}

            {isPredictors && (
              <PredictorMergeSuggestions
                thread={action.thread}
                currentPredictors={conversation.audience?.predictors}
                originalDelta={suggestionsDelta}
                delta={delta}
                onDeltaChange={handleDeltaChange}
                prettifier={(value) =>
                  typeof value === "string"
                    ? transformPredictorAttribute(value)
                    : value
                }
              />
            )}

            {isCloneTaxonomyAudience && (
              <TaxonomyAudienceMergeSuggestions
                delta={delta}
                onTaxonomyAudienceSelect={handleTaxonomyAudienceSelect}
              />
            )}

            {isDataSource && (
              <DataSourceMergeSuggestions
                delta={delta}
                onDataSourceSelect={handleDataSourceSelect}
              />
            )}

            {!isKeywords &&
              !isFilters &&
              !isPredictors &&
              !isDataSource &&
              !isCloneTaxonomyAudience && (
                <div className="h-full flex flex-col items-center justify-center text-neutral-300 max-w-sm mx-auto gap-3">
                  <MessagesSquare className="w-12 h-12 opacity-50" />
                  <p className="text-sm text-center">
                    No suggestions available.
                    <br />
                    Use the chat to ask for changes.
                  </p>
                </div>
              )}
          </div>

          {/* Footer buttons */}
          <div className="p-4 pt-3 border-t flex gap-2 justify-end bg-neutral-600">
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              variant="default"
              onClick={handleApply}
              disabled={!hasChanges}
            >
              Apply
            </Button>
          </div>
        </div>

        {/* Right Column - Chat UI */}
        <ConversationChatUI
          className="flex-1 pl-4"
          conversation={conversation}
          thread={action.thread}
          actionId={action.actionId}
        />
      </div>
    </Modal>
  );
};

// MARK: pure functions
const hasEntries = (value: Suggestion | undefined) => {
  if (!value) return false;

  // Handle arrays (KeywordsSuggestion or TaxonomyAudiencesSuggestion)
  if (Array.isArray(value)) return value.length > 0;

  // Handle objects (FiltersSuggestion - Record<string, string[] | CustomAttributeFilter[]>)
  if (typeof value === "object") {
    return Object.keys(value).length > 0;
  }

  return false;
};

export default ConversationActionModal;
