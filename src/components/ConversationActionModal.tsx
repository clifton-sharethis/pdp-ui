import { MessagesSquare } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import ErrorBoundary from "@/components/ErrorBoundary";
import Modal from "@/components/Modal";
import SingleFilterEditor from "@/components/SingleFilterEditor";
import Button from "@/components/ui/ShadcnButton";
import { ConversationUIStoreProvider } from "@/contexts/Conversation";
import { useAudienceFiltersSchema } from "@/hooks/useAudienceFiltersSchema";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useCurrentOrganizationUntransformed from "@/hooks/useCurrentOrganizationUntransformed";
import { API } from "@/lib/services/api";
import { CustomAttributeFilter } from "@/models/Audience";
import { ActionDefinition, ActionDelta } from "@/models/HistoryItem/Common";
import ConversationEntries from "@/pages/authenticated/conversation/assistant/ConversationEntries";
import ConversationPrompt from "@/pages/authenticated/conversation/assistant/ConversationPrompt";

import Card from "./Card";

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
  const { data: conversation } = useCurrentConversation();
  const conversationQuery = useCurrentConversation();

  // MARK: queries
  const { data: { organization: currentOrganization } = {} } =
    useCurrentOrganizationUntransformed();

  const { data: audienceFiltersSchema } = useAudienceFiltersSchema(
    conversation?.audience?.filters
  );

  // MARK: state
  const [delta, setDelta] = useState<ActionDelta>({});

  // MARK: memos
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

  useEffect(
    function loadSuggestionsFromConversation() {
      if (!action || !conversation) return;

      // Use suggestions from conversation as source of truth
      const threadSuggestions = conversation.suggestions?.[action.thread];

      if (threadSuggestions) {
        setDelta({
          additions: threadSuggestions.additions || {},
          removals: threadSuggestions.removals || {},
        });
      } else {
        setDelta({});
      }
    },
    [action, conversation]
  );

  // MARK: handlers
  function handleOpenChange(newOpen: boolean) {
    onOpenChange(newOpen);

    // Reset state when closing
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

  // Manual edit handlers
  function handleAdditionsChange(filterKey: string, newValue?: string[]) {
    setDelta((prev) => {
      const additions = (prev.additions || {}) as Record<string, string[]>;
      const newAdditions = { ...additions };

      if (!newValue || newValue.length === 0) {
        delete newAdditions[filterKey];
      } else {
        newAdditions[filterKey] = newValue;
      }

      const newDelta = {
        ...prev,
        additions: newAdditions,
      };

      // Send to server immediately
      if (conversation?._id && action?.thread) {
        API.updateConversationSuggestions(conversation._id, {
          additions: newAdditions,
          removals: undefined,
          thread: action.thread,
        }).catch((error) => {
          console.error("Failed to send additions to server:", error);
        });
      }

      return newDelta;
    });
  }

  function handleRemovalsChange(filterKey: string, newValue?: string[]) {
    setDelta((prev) => {
      const removals = (prev.removals || {}) as Record<string, string[]>;
      const newRemovals = { ...removals };

      if (!newValue || newValue.length === 0) {
        delete newRemovals[filterKey];
      } else {
        newRemovals[filterKey] = newValue;
      }

      const newDelta = {
        ...prev,
        removals: newRemovals,
      };

      // Send to server immediately
      if (conversation?._id && action?.thread) {
        API.updateConversationSuggestions(conversation._id, {
          additions: undefined,
          removals: newRemovals,
          thread: action.thread,
        }).catch((error) => {
          console.error("Failed to send removals to server:", error);
        });
      }

      return newDelta;
    });
  }

  if (!action || !conversation) return null;

  const title = action.name
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  const footer = (
    <>
      <Button variant="outline" onClick={handleCancel}>
        Cancel
      </Button>
      <Button variant="default" onClick={handleApply}>
        Apply
      </Button>
    </>
  );

  // MARK: render
  return (
    <Modal
      open={externalOpen}
      onOpenChange={handleOpenChange}
      title={title}
      footer={footer}
      wrapperClassName="sm:h-screen sm:my-0"
      contentClassName="p-0"
    >
      {/* Two Column Layout */}
      <div className="flex flex-col sm:flex-row h-full overflow-hidden">
        {/* Left Column - Preview/Context Area */}
        <div className="flex-1 border-r p-4 overflow-y-auto overflow-x-hidden">
          {delta.additions &&
            !Array.isArray(delta.additions) &&
            Object.keys(delta.additions).length > 0 && (
              <div className="space-y-2 mb-4">
                {/* MARK: Additions
                 */}
                <Card label="Additions">
                  <div className="flex gap-2 flex-wrap">
                    {Object.entries(delta.additions).map(
                      ([filterKey, filterValues]) => {
                        const normalizedKey = normalizeFilterKey(filterKey);
                        const schema = allFiltersSchema.find(
                          (filter) => filter.key === normalizedKey
                        );

                        let normalizedValues = normalizeFilterValue(
                          filterKey,
                          filterValues as string[] | CustomAttributeFilter[]
                        );

                        // For custom_attributes, convert labels to values
                        if (
                          normalizedKey === "custom_attributes" &&
                          schema?.options
                        ) {
                          normalizedValues = normalizedValues
                            .map((label) => {
                              const option = schema.options?.find(
                                (opt) => opt.label === label
                              );
                              return option?.value || label;
                            })
                            .filter(Boolean);
                        }

                        return (
                          <SingleFilterEditor
                            key={`add-${filterKey}`}
                            schema={schema}
                            value={normalizedValues}
                            onChange={(newValue) =>
                              handleAdditionsChange(normalizedKey, newValue)
                            }
                          />
                        );
                      }
                    )}
                  </div>
                </Card>
              </div>
            )}

          {/* MARK: Removals
           */}
          {delta.removals &&
            !Array.isArray(delta.removals) &&
            Object.keys(delta.removals).length > 0 && (
              <div className="space-y-2">
                <Card label="Removals">
                  <div className="flex gap-2 flex-wrap">
                    {Object.entries(delta.removals).map(
                      ([filterKey, filterValues]) => {
                        const normalizedKey = normalizeFilterKey(filterKey);
                        const schema = allFiltersSchema.find(
                          (filter) => filter.key === normalizedKey
                        );

                        let normalizedValues = normalizeFilterValue(
                          filterKey,
                          filterValues as string[] | CustomAttributeFilter[]
                        );

                        // For custom_attributes, convert labels to values
                        if (
                          normalizedKey === "custom_attributes" &&
                          schema?.options
                        ) {
                          normalizedValues = normalizedValues
                            .map((label) => {
                              const option = schema.options?.find(
                                (opt) => opt.label === label
                              );
                              return option?.value || label;
                            })
                            .filter(Boolean);
                        }

                        return (
                          <SingleFilterEditor
                            key={`remove-${filterKey}`}
                            schema={schema}
                            value={normalizedValues}
                            onChange={(newValue) =>
                              handleRemovalsChange(normalizedKey, newValue)
                            }
                          />
                        );
                      }
                    )}
                  </div>
                </Card>
              </div>
            )}

          {(!delta.additions ||
            Array.isArray(delta.additions) ||
            Object.keys(delta.additions).length === 0) &&
            (!delta.removals ||
              Array.isArray(delta.removals) ||
              Object.keys(delta.removals).length === 0) && (
              <div className="h-full flex flex-col items-center justify-center text-neutral-300 max-w-sm mx-auto gap-3">
                <MessagesSquare className="w-12 h-12 opacity-50" />
                <p className="text-sm text-center">
                  No suggestions yet. Use the chat and be specific about what
                  you'd like to do.
                </p>
              </div>
            )}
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

// Helper function to normalize filter key to snake_case
const normalizeFilterKey = (key: string): string => {
  // Convert camelCase to snake_case (e.g., customAttributes -> custom_attributes)
  return key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
};

// Helper function to normalize filter values for display
// Converts CustomAttributeFilter[] to string[] for rendering
const normalizeFilterValue = (
  filterKey: string,
  filterValue: string[] | CustomAttributeFilter[]
): string[] => {
  const normalizedKey = normalizeFilterKey(filterKey);
  if (normalizedKey === "custom_attributes" && Array.isArray(filterValue)) {
    // Check if it's an array of CustomAttributeFilter objects
    if (filterValue.length > 0 && typeof filterValue[0] === "object") {
      return (filterValue as CustomAttributeFilter[]).map((attr) => attr.key);
    }
  }
  return filterValue as string[];
};

export default ConversationActionModal;
