import { MessagesSquare } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import ErrorBoundary from "@/components/ErrorBoundary";
import InstantKeywordsEditor from "@/components/InstantKeywordsEditor";
import Modal from "@/components/Modal";
import SingleFilterEditor from "@/components/SingleFilterEditor";
import Button from "@/components/ui/ShadcnButton";
import { ConversationUIStoreProvider } from "@/contexts/Conversation";
import { useAudienceFiltersSchema } from "@/hooks/useAudienceFiltersSchema";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useCurrentOrganizationUntransformed from "@/hooks/useCurrentOrganizationUntransformed";
import { camelCaseToSnakeCase } from "@/lib/caseUtils";
import { prettifyKeyword } from "@/lib/keywordUtils";
import { API } from "@/lib/services/api";
import { CustomAttributeFilter } from "@/models/Audience";
import {
  ActionDefinition,
  ActionDelta,
  ActionNameLabels,
} from "@/models/HistoryItem/Common";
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

  // Filter edit handlers
  function handleFilterAdditionsChange(filterKey: string, newValue?: string[]) {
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

  function handleFilterRemovalsChange(filterKey: string, newValue?: string[]) {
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

  // Keyword handlers
  function handleKeywordAdditionsChange(newKeywords: string[]) {
    setDelta((prev) => {
      const newDelta = {
        ...prev,
        additions: newKeywords,
      };

      // Send to server immediately
      if (conversation?._id && action?.thread) {
        API.updateConversationSuggestions(conversation._id, {
          additions: newKeywords,
          removals: undefined,
          thread: action.thread,
        }).catch((error) => {
          console.error("Failed to send keyword additions to server:", error);
        });
      }

      return newDelta;
    });
  }

  function handleKeywordRemovalsChange(newKeywords: string[]) {
    setDelta((prev) => {
      const newDelta = {
        ...prev,
        removals: newKeywords,
      };

      // Send to server immediately
      if (conversation?._id && action?.thread) {
        API.updateConversationSuggestions(conversation._id, {
          additions: undefined,
          removals: newKeywords,
          thread: action.thread,
        }).catch((error) => {
          console.error("Failed to send keyword removals to server:", error);
        });
      }

      return newDelta;
    });
  }

  if (!action || !conversation) return null;

  const title = ActionNameLabels[action.name];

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

  const isKeywords = action.name === "set_keywords";
  const isFilters = action.name === "set_filters";

  const hasKeywordAdditions =
    isKeywords && Array.isArray(delta.additions) && delta.additions.length > 0;
  const hasKeywordRemovals =
    isKeywords && Array.isArray(delta.removals) && delta.removals.length > 0;
  const hasFilterAdditions =
    isFilters && delta.additions && Object.keys(delta.additions).length > 0;
  const hasFilterRemovals =
    isFilters && delta.removals && Object.keys(delta.removals).length > 0;

  // Type-safe getters for filter data
  const filterAdditions =
    isFilters && delta.additions
      ? (delta.additions as Record<string, string[] | CustomAttributeFilter[]>)
      : {};
  const filterRemovals =
    isFilters && delta.removals
      ? (delta.removals as Record<string, string[] | CustomAttributeFilter[]>)
      : {};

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
          {/* MARK: Keywords rendering */}
          {isKeywords && (
            <>
              {hasKeywordAdditions && (
                <div className="space-y-2 mb-4">
                  <Card label="Additions">
                    <InstantKeywordsEditor
                      keywords={delta.additions as string[]}
                      onChange={handleKeywordAdditionsChange}
                      prettifier={prettifyKeyword}
                    />
                  </Card>
                </div>
              )}

              {hasKeywordRemovals && (
                <div className="space-y-2">
                  <Card label="Removals">
                    <InstantKeywordsEditor
                      keywords={delta.removals as string[]}
                      onChange={handleKeywordRemovalsChange}
                      prettifier={prettifyKeyword}
                    />
                  </Card>
                </div>
              )}

              {!hasKeywordAdditions && !hasKeywordRemovals && (
                <div className="h-full flex flex-col items-center justify-center text-neutral-300 max-w-sm mx-auto gap-3">
                  <MessagesSquare className="w-12 h-12 opacity-50" />
                  <p className="text-sm text-center">
                    No suggestions yet. Use the chat and be specific about what
                    you'd like to do.
                  </p>
                </div>
              )}
            </>
          )}

          {/* MARK: Filters rendering */}
          {isFilters && (
            <>
              {hasFilterAdditions && (
                <div className="space-y-2 mb-4">
                  <Card label="Additions">
                    <div className="flex gap-2 flex-wrap">
                      {Object.entries(filterAdditions).map(
                        ([filterKey, filterValues]) => {
                          const normalizedKey = camelCaseToSnakeCase(filterKey);
                          const schema = allFiltersSchema.find(
                            (filter) => filter.key === normalizedKey
                          );

                          let normalizedValues: string[];
                          if (
                            normalizedKey === "custom_attributes" &&
                            Array.isArray(filterValues)
                          ) {
                            // Check if it's an array of CustomAttributeFilter objects
                            if (
                              filterValues.length > 0 &&
                              typeof filterValues[0] === "object"
                            ) {
                              normalizedValues = (
                                filterValues as CustomAttributeFilter[]
                              ).map((attr) => attr.key);
                            } else {
                              normalizedValues = filterValues as string[];
                            }
                          } else {
                            normalizedValues = filterValues as string[];
                          }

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
                                handleFilterAdditionsChange(
                                  normalizedKey,
                                  newValue
                                )
                              }
                            />
                          );
                        }
                      )}
                    </div>
                  </Card>
                </div>
              )}

              {hasFilterRemovals && (
                <div className="space-y-2">
                  <Card label="Removals">
                    <div className="flex gap-2 flex-wrap">
                      {Object.entries(filterRemovals).map(
                        ([filterKey, filterValues]) => {
                          const normalizedKey = camelCaseToSnakeCase(filterKey);
                          const schema = allFiltersSchema.find(
                            (filter) => filter.key === normalizedKey
                          );

                          // Convert CustomAttributeFilter[] to string[] for display
                          let normalizedValues: string[];
                          if (
                            normalizedKey === "custom_attributes" &&
                            Array.isArray(filterValues)
                          ) {
                            // Check if it's an array of CustomAttributeFilter objects
                            if (
                              filterValues.length > 0 &&
                              typeof filterValues[0] === "object"
                            ) {
                              normalizedValues = (
                                filterValues as CustomAttributeFilter[]
                              ).map((attr) => attr.key);
                            } else {
                              normalizedValues = filterValues as string[];
                            }
                          } else {
                            normalizedValues = filterValues as string[];
                          }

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
                                handleFilterRemovalsChange(
                                  normalizedKey,
                                  newValue
                                )
                              }
                            />
                          );
                        }
                      )}
                    </div>
                  </Card>
                </div>
              )}

              {!hasFilterAdditions && !hasFilterRemovals && (
                <div className="h-full flex flex-col items-center justify-center text-neutral-300 max-w-sm mx-auto gap-3">
                  <MessagesSquare className="w-12 h-12 opacity-50" />
                  <p className="text-sm text-center">
                    No suggestions yet. Use the chat and be specific about what
                    you'd like to do.
                  </p>
                </div>
              )}
            </>
          )}

          {/* MARK: Other action types */}
          {!isKeywords && !isFilters && (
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

export default ConversationActionModal;
