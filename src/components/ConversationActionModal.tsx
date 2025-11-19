import { useQuery } from "@tanstack/react-query";
import { MessagesSquare } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import ErrorBoundary from "@/components/ErrorBoundary";
import FilterMergeSuggestions from "@/components/FilterMergeSuggestions";
import KeywordMergeSuggestions from "@/components/KeywordMergeSuggestions";
import Modal from "@/components/Modal";
import PredictorMergeSuggestions from "@/components/PredictorMergeSuggestions";
import Button from "@/components/ui/ShadcnButton";
import { ConversationUIStoreProvider } from "@/contexts/Conversation";
import { useAudienceFiltersSchema } from "@/hooks/useAudienceFiltersSchema";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useCurrentOrganizationUntransformed from "@/hooks/useCurrentOrganizationUntransformed";
import { prettifyKeyword } from "@/lib/keywordUtils";
import { transformPredictorAttribute } from "@/lib/predictors";
import { API } from "@/lib/services/api";
import {
  ActionDefinition,
  ActionDelta,
  ActionNameLabels,
} from "@/models/HistoryItem/Common";
import { PredictorAttribute } from "@/models/PredictorAttribute";
import ConversationEntries from "@/pages/authenticated/conversation/assistant/ConversationEntries";
import ConversationPrompt from "@/pages/authenticated/conversation/assistant/ConversationPrompt";

export interface ConversationActionModalProps {
  className?: string;
  wrapperClassName?: string;
  contentClassName?: string;
  action: ActionDefinition | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onApply?: (actionId: string, delta: ActionDelta) => void;
}

/**
 * A modal component for applying actions from the chat assistant.
 * Displays a two-column layout with filter changes preview on the left and chat interface on the right.
 */
const ConversationActionModal: React.FC<ConversationActionModalProps> = ({
  action,
  open: externalOpen,
  onOpenChange = () => {},
  onApply = () => {},
}) => {
  // MARK: queries
  const { data: conversation } = useCurrentConversation();
  const conversationQuery = useCurrentConversation();

  const { data: { organization: currentOrganization } = {} } =
    useCurrentOrganizationUntransformed();

  const { data: audienceFiltersSchema } = useAudienceFiltersSchema(
    conversation?.audience?.filters
  );

  const { data: predictorOptions } = useQuery({
    queryKey: ["predictors"],
    queryFn: () => API.getPredictorAttributes(""),
    select: (data) =>
      data?.map((item: PredictorAttribute) => ({
        label: item.transformed,
        value: item.original,
      })),
  });

  // MARK: state
  const [delta, setDelta] = useState<ActionDelta>({});

  // MARK: memos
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

  const suggestionsDelta = useMemo(() => {
    if (!action || !conversation) return {};
    const threadSuggestions = conversation.suggestions?.[action.thread];
    return threadSuggestions
      ? {
          additions: threadSuggestions.additions || {},
          removals: threadSuggestions.removals || {},
        }
      : {};
  }, [action, conversation]);

  const customAttributesFilter = useMemo(() => {
    if (!currentOrganization?.custom_attributes || !conversationQuery.data)
      return null;

    if (conversationQuery.data.dataSource?.name !== "Predactiv") {
      return null;
    }

    const customAttributeValues = Object.values(
      currentOrganization.custom_attributes
    );
    if (customAttributeValues.length === 0) return null;

    return {
      key: "custom_attributes",
      label: "Custom Attributes",
      options: customAttributeValues.map((attr) => ({
        value: attr.key,
        label: attr.name,
        disabled: false,
      })),
      disabled: false,
      sortOptions: true,
    };
  }, [currentOrganization?.custom_attributes, conversationQuery]);

  const allFiltersSchema = useMemo(() => {
    const filters = [...(audienceFiltersSchema || [])];
    if (customAttributesFilter) {
      filters.push(customAttributesFilter);
    }
    return filters;
  }, [audienceFiltersSchema, customAttributesFilter]);

  // MARK: effects
  useEffect(function syncDeltaWithSuggestions() {
    if (externalOpen) {
      setDelta(suggestionsDelta);
    }
  }, [suggestionsDelta, externalOpen]);

  // MARK: handlers
  function handleOpenChange(newOpen: boolean) {
    onOpenChange(newOpen);

    if (!newOpen) {
      setDelta({});
    }
  }

  function handleCancel() {
    onOpenChange(false);
  }

  function handleApply() {
    if (action) {
      onApply(action.actionId, delta);
      onOpenChange(false);
    }
  }

  function handleDeltaChange(newDelta: ActionDelta) {
    setDelta(newDelta);
  }

  if (!action || !conversation) return null;

  const title = ActionNameLabels[action.name];

  return (
    <Modal
      open={externalOpen}
      onOpenChange={handleOpenChange}
      title={title}
      description={action.description}
      wrapperClassName="sm:h-screen sm:my-0"
      contentClassName="p-0"
    >
      <div className="flex flex-col sm:flex-row h-full overflow-hidden">
        <div className="flex-1 border-r flex flex-col overflow-hidden">
          <div className="flex-1 p-4 overflow-y-auto overflow-x-hidden">
            {isKeywords && (
              <KeywordMergeSuggestions
                conversationId={conversation._id}
                thread={action.thread}
                currentKeywords={conversation.audience?.keywords}
                delta={delta}
                onDeltaChange={handleDeltaChange}
                prettifier={prettifyKeyword}
              />
            )}

            {isFilters && (
              <FilterMergeSuggestions
                thread={action.thread}
                currentFilters={conversation.audience?.filters}
                delta={delta}
                filtersSchema={allFiltersSchema}
                onDeltaChange={handleDeltaChange}
              />
            )}

            {isPredictors && (
              <PredictorMergeSuggestions
                conversationId={conversation._id}
                thread={action.thread}
                currentPredictors={conversation.audience?.predictors}
                delta={delta}
                options={predictorOptions}
                onDeltaChange={handleDeltaChange}
                prettifier={(value) =>
                  typeof value === "string"
                    ? transformPredictorAttribute(value)
                    : value
                }
              />
            )}

            {!isKeywords && !isFilters && !isPredictors && (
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
          <div className="p-4 border-t flex gap-2 justify-end bg-neutral-600">
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button variant="default" onClick={handleApply}>
              Apply
            </Button>
          </div>
        </div>

        {/* Right Column - Chat UI */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <ErrorBoundary
            inline
            onError={(error, errorInfo) => {
              console.error("Error in ConversationActionModal chat UI:", {
                error,
                errorInfo,
                actionId: action.actionId,
                thread: action.thread,
              });
            }}
          >
            <ConversationUIStoreProvider>
              <ConversationEntries
                className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar px-4 pt-4"
                conversation={conversation}
                thread={action.thread}
              />
              <div className="px-4 pb-3">
                <ConversationPrompt
                  conversation={conversation}
                  thread={action.thread}
                />
              </div>
            </ConversationUIStoreProvider>
          </ErrorBoundary>
        </div>
      </div>
    </Modal>
  );
};

export default ConversationActionModal;
