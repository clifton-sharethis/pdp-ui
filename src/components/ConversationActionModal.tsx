import { MessagesSquare } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import ConversationChatUI from "@/components/ConversationChatUI";
import FilterMergeSuggestions from "@/components/FilterMergeSuggestions";
import KeywordMergeSuggestions from "@/components/KeywordMergeSuggestions";
import Modal from "@/components/Modal";
import PredictorMergeSuggestions from "@/components/PredictorMergeSuggestions";
import Button from "@/components/ui/ShadcnButton";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { prettifyKeyword } from "@/lib/keywordUtils";
import { transformPredictorAttribute } from "@/lib/predictors";
import {
  ActionDefinition,
  ActionDelta,
  ActionNameLabels,
} from "@/models/HistoryItem/Common";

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
  const hasChanges = useMemo(() => {
    return hasEntries(delta.additions) || hasEntries(delta.removals);
  }, [delta.additions, delta.removals]);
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

  // MARK: render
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

            {isDataSource && (
              <div className="h-full flex flex-col items-center justify-center text-neutral-300 max-w-sm mx-auto gap-3">
                <MessagesSquare className="w-12 h-12 opacity-50" />
                <p className="text-sm text-center">
                  Data source suggestions are not yet supported.
                  <br />
                  Use the chat to discuss data source changes.
                </p>
              </div>
            )}

            {!isKeywords && !isFilters && !isPredictors && !isDataSource && (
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
        <div className="flex-1 flex flex-col overflow-hidden">
          <ConversationChatUI
            conversation={conversation}
            thread={action.thread}
            actionId={action.actionId}
            entriesClassName="px-4 pt-4"
            promptClassName="px-4 pb-3"
          />
        </div>
      </div>
    </Modal>
  );
};

const hasEntries = (value: unknown) => {
  if (Array.isArray(value)) return value.length > 0;
  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>).length > 0;
  }
  return false;
};

export default ConversationActionModal;
