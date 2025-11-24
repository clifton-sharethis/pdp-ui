import { MessagesSquare } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import ErrorBoundary from "@/components/ErrorBoundary";
import FilterMergeSuggestions from "@/components/FilterMergeSuggestions";
import KeywordMergeSuggestions from "@/components/KeywordMergeSuggestions";
import Modal from "@/components/Modal";
import PredictorMergeSuggestions from "@/components/PredictorMergeSuggestions";
import Button from "@/components/ui/ShadcnButton";
import { ConversationUIStoreProvider } from "@/contexts/Conversation";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { prettifyKeyword } from "@/lib/keywordUtils";
import { transformPredictorAttribute } from "@/lib/predictors";
import {
  ActionDefinition,
  ActionDelta,
  ActionNameLabels,
} from "@/models/HistoryItem/Common";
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
  // MARK: queries
  const { data: conversation } = useCurrentConversation();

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

  // MARK: effects
  useEffect(
    function syncDeltaWithBackendSuggestions() {
      if (open) {
        setDelta(suggestionsDelta);
      }
    },
    [suggestionsDelta, open]
  );

  // MARK: handlers
  function handleOpenChange(newOpen: boolean) {
    onOpenChange(newOpen);

    // Clear state on close
    if (!newOpen) {
      setDelta({});
    }
  }

  function handleCancel() {
    handleOpenChange(false);
  }

  function handleApply() {
    if (action) {
      onApply(action.actionId, delta);
      handleOpenChange(false);
    }
  }

  function handleDeltaChange(newDelta: ActionDelta) {
    setDelta(newDelta);
  }

  if (!action || !conversation) return null;

  const title = ActionNameLabels[action.name];

  return (
    <Modal
      wrapperClassName="sm:h-screen sm:my-0"
      contentClassName="p-0"
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      description={action.description}
    >
      <div className="flex flex-col sm:flex-row h-full overflow-hidden">
        <div className="flex-1 border-r flex flex-col overflow-hidden">
          <div className="flex-1 p-4 overflow-y-auto overflow-x-hidden">
            {isKeywords && (
              <KeywordMergeSuggestions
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
                onDeltaChange={handleDeltaChange}
              />
            )}

            {isPredictors && (
              <PredictorMergeSuggestions
                thread={action.thread}
                currentPredictors={conversation.audience?.predictors}
                delta={delta}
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
