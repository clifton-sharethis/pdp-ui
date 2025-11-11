import { useQueryClient } from "@tanstack/react-query";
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
import { Conversation } from "@/models/Conversation";
import {
  ActionDefinition,
  ActionDelta,
  CommonHistoryItem,
} from "@/models/HistoryItem/Common";
import ConversationEntries from "@/pages/authenticated/conversation/assistant/ConversationEntries";
import ConversationPrompt from "@/pages/authenticated/conversation/assistant/ConversationPrompt";
import { getConversationQueryKey } from "@/queries/conversation";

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
  const queryClient = useQueryClient();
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

  const threadVisibleHistory = useMemo(() => {
    if (!conversation || !action) return [];

    return conversation?.history.filter((item) => {
      if (item.hidden) {
        return false;
      }

      return item.thread === action.thread;
    });
  }, [conversation, action]);

  const lastMessage = useMemo(() => {
    return threadVisibleHistory[threadVisibleHistory.length - 1];
  }, [threadVisibleHistory]);

  const allAssistantSuggestions = useMemo(() => {
    return threadVisibleHistory.filter(
      (msg) => msg.role === "assistant" && hasAnySuggestions(msg)
    );
  }, [threadVisibleHistory]);

  // MARK: effects
  useEffect(
    function initializeThreadOnActionOpen() {
      if (!conversation || !action) return; // we need the requirements to start reacting

      // if there's already suggestions with content, don't re-initialize
      if (lastMessage && hasAnySuggestions(lastMessage)) {
        return;
      }

      const initializeThread = async () => {
        try {
          // Send initial message to the thread to initialize it
          await API.replyConversation(
            conversation._id,
            {
              content: "",
              thread: action.thread,
            },
            {
              onData: () => {},
              onEnd: async (updatedConversation: Conversation) => {
                queryClient.setQueryData(
                  getConversationQueryKey(conversation._id),
                  () => updatedConversation
                );
              },
            }
          );
        } catch (error) {
          console.warn("Failed to initialize thread:", error);
        }
      };

      initializeThread();
    },
    [conversation, action, queryClient, lastMessage]
  );

  useEffect(
    function extractAndMergeDeltaFromAllAssistantSuggestions() {
      if (!action || !conversation || allAssistantSuggestions.length === 0)
        return;

      const priorFilters = conversation.audience?.filters || {};

      const isInPrior = (key: string, value: string): boolean => {
        // Normalize the key to match backend format (snake_case)
        const normalizedKey = normalizeFilterKey(key);
        const priorValues = priorFilters[normalizedKey];
        if (!priorValues || !Array.isArray(priorValues)) return false;

        // Handle custom_attributes specially (compare by key/name)
        if (normalizedKey === "custom_attributes") {
          if (
            priorValues.length > 0 &&
            typeof priorValues[0] === "object" &&
            "key" in priorValues[0]
          ) {
            const priorCustomAttributes =
              priorValues as unknown as CustomAttributeFilter[];
            return priorCustomAttributes.some(
              (attr) => attr.key === value || attr.name === value
            );
          }
          return false;
        }

        return priorValues.includes(value);
      };

      // Merge all suggestions chronologically, considering prior state
      const mergedDelta: ActionDelta = {
        additions: {},
        removals: {},
      };

      allAssistantSuggestions.forEach((msg) => {
        const suggestedAdditions = msg.suggestedAdditions || {};
        const suggestedRemovals = msg.suggestedRemovals || {};

        // Process additions
        Object.entries(suggestedAdditions).forEach(([key, values]) => {
          if (!Array.isArray(values)) return;

          values.forEach((value: string) => {
            // Skip if already in prior state (no need to add)
            if (isInPrior(key, value)) {
              return;
            }

            // Initialize additions as Record if needed
            if (
              !mergedDelta.additions ||
              Array.isArray(mergedDelta.additions)
            ) {
              mergedDelta.additions = {};
            }
            if (!mergedDelta.additions[key]) {
              mergedDelta.additions[key] = [];
            }

            const additionsArray = mergedDelta.additions[key] as string[];
            const removalsRecord = mergedDelta.removals as
              | Record<string, string[]>
              | undefined;
            const removalsArray = removalsRecord?.[key] as string[] | undefined;

            // If it's in removals, remove it from there (we're undoing a removal)
            if (removalsArray?.includes(value)) {
              removalsRecord![key] = removalsArray.filter((v) => v !== value);
              if (removalsRecord![key].length === 0) {
                delete removalsRecord![key];
              }
              return;
            }

            // Add to additions if not already there
            if (!additionsArray.includes(value)) {
              additionsArray.push(value);
            }
          });
        });

        // Process removals
        Object.entries(suggestedRemovals).forEach(([key, values]) => {
          if (!Array.isArray(values)) return;

          values.forEach((value: string) => {
            const inPrior = isInPrior(key, value);

            // Initialize removals as Record if needed
            if (!mergedDelta.removals || Array.isArray(mergedDelta.removals)) {
              mergedDelta.removals = {};
            }

            const additionsRecord = mergedDelta.additions as
              | Record<string, string[]>
              | undefined;
            const additionsArray = additionsRecord?.[key] as
              | string[]
              | undefined;

            if (!inPrior) {
              // Not in prior, so check if it's in additions and remove it (cancel out)
              if (additionsArray?.includes(value)) {
                additionsRecord![key] = additionsArray.filter(
                  (v) => v !== value
                );
                if (additionsRecord![key].length === 0) {
                  delete additionsRecord![key];
                }
              }
            } else {
              // In prior, so add to removals
              if (!mergedDelta.removals[key]) {
                mergedDelta.removals[key] = [];
              }

              const removalsArray = mergedDelta.removals[key] as string[];

              if (!removalsArray.includes(value)) {
                removalsArray.push(value);
              }

              // Also remove from additions if it's there
              if (additionsArray?.includes(value)) {
                additionsRecord![key] = additionsArray.filter(
                  (v) => v !== value
                );
                if (additionsRecord![key].length === 0) {
                  delete additionsRecord![key];
                }
              }
            }
          });
        });
      });

      setDelta(mergedDelta);
    },
    [action, conversation, allAssistantSuggestions]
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
              <div className="h-full flex items-center justify-center text-neutral-300">
                <p className="text-sm text-center">
                  No changes yet. Use the chat to specify what you'd like to add
                  or remove.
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

// if we have anything here let's consider it's a suggestion.
// there are situations where it has no suggestions and an empty object is returned
const hasAnySuggestions = (msg: CommonHistoryItem) => {
  const hasAdditions = !!msg.suggestedAdditions;
  const hasRemovals = !!msg.suggestedRemovals;
  return hasAdditions || hasRemovals;
};

export default ConversationActionModal;
