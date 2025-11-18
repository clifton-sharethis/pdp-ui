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
import { camelCaseToSnakeCase } from "@/lib/caseUtils";
import { prettifyKeyword } from "@/lib/keywordUtils";
import { transformPredictorAttribute } from "@/lib/predictors";
import { API } from "@/lib/services/api";
import { CustomAttributeFilter } from "@/models/Audience";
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
      data?.map((item) => ({
        label: item.transformed,
        value: item.original,
      })),
  });

  // MARK: state
  const [delta, setDelta] = useState<ActionDelta>({});

  // MARK: memos
  const isKeywords = useMemo(() => action?.name === "set_keywords", [action?.name]);
  const isFilters = useMemo(() => action?.name === "set_filters", [action?.name]);
  const isPredictors = useMemo(() => action?.name === "set_predictors", [action?.name]);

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

  const filterAdditions = useMemo(
    () =>
      isFilters && delta.additions
        ? (delta.additions as Record<
            string,
            string[] | CustomAttributeFilter[]
          >)
        : {},
    [isFilters, delta.additions]
  );

  const filterRemovals = useMemo(
    () =>
      isFilters && delta.removals
        ? (delta.removals as Record<string, string[] | CustomAttributeFilter[]>)
        : {},
    [isFilters, delta.removals]
  );

  const previewKeywords = useMemo(() => {
    if (!isKeywords || !conversation?.audience?.keywords) return [];

    const current = toStringArray(conversation.audience.keywords);
    const additions = toStringArray(delta.additions);
    const removals = toStringArray(delta.removals);

    const afterRemovals = current.filter((kw) => !removals.includes(kw));
    const uniqueAdditions = additions.filter((kw) => !afterRemovals.includes(kw));

    return [...afterRemovals, ...uniqueAdditions];
  }, [
    isKeywords,
    conversation?.audience?.keywords,
    delta.additions,
    delta.removals,
  ]);

  const previewFilters = useMemo(() => {
    if (!isFilters || !conversation?.audience?.filters) return {};

    const current = conversation.audience.filters || {};
    const result: Record<string, string[]> = {};

    // Start with all current filters
    Object.entries(current).forEach(([key, values]) => {
      if (Array.isArray(values)) {
        result[key] = values.filter((v): v is string => typeof v === "string");
      }
    });

    // Apply removals
    Object.entries(filterRemovals).forEach(([key, valuesToRemove]) => {
      if (result[key]) {
        const removeSet = new Set(
          Array.isArray(valuesToRemove) ? (valuesToRemove as string[]) : []
        );
        result[key] = result[key].filter((v) => !removeSet.has(v));

        // Remove empty filters
        if (result[key].length === 0) {
          delete result[key];
        }
      }
    });

    // Apply additions
    Object.entries(filterAdditions).forEach(([key, valuesToAdd]) => {
      const normalizedKey = camelCaseToSnakeCase(key);
      const values = Array.isArray(valuesToAdd) ? valuesToAdd : [];

      let normalizedValues: string[];
      if (
        normalizedKey === "custom_attributes" &&
        values.length > 0 &&
        typeof values[0] === "object"
      ) {
        normalizedValues = (values as CustomAttributeFilter[]).map(
          (attr) => attr.key
        );
      } else {
        normalizedValues = values as string[];
      }

      if (!result[normalizedKey]) {
        result[normalizedKey] = [];
      }

      normalizedValues.forEach((value) => {
        if (!result[normalizedKey].includes(value)) {
          result[normalizedKey].push(value);
        }
      });
    });

    return result;
  }, [
    isFilters,
    conversation?.audience?.filters,
    filterAdditions,
    filterRemovals,
  ]);

  const previewPredictors = useMemo(() => {
    if (!isPredictors) return [];

    const current = toStringArray(conversation?.audience?.predictors);
    const additions = toStringArray(delta.additions);
    const removals = toStringArray(delta.removals);

    const afterRemovals = current.filter((pred) => !removals.includes(pred));
    const uniqueAdditions = additions.filter((pred) => !afterRemovals.includes(pred));

    return [...afterRemovals, ...uniqueAdditions];
  }, [
    isPredictors,
    conversation?.audience?.predictors,
    delta.additions,
    delta.removals,
  ]);

  // MARK: effects
  useEffect(
    function loadSuggestionsFromConversation() {
      if (!action || !conversation) return;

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

  function handleKeywordAdditionsChange(newKeywords: string[]) {
    setDelta((prev) => {
      const newDelta = {
        ...prev,
        additions: newKeywords,
      };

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

  function handlePredictorAdditionsChange(newPredictors: string[]) {
    setDelta((prev) => {
      const newDelta = {
        ...prev,
        additions: newPredictors,
      };

      if (conversation?._id && action?.thread) {
        API.updateConversationSuggestions(conversation._id, {
          additions: newPredictors,
          removals: undefined,
          thread: action.thread,
        }).catch((error) => {
          console.error("Failed to send predictor additions to server:", error);
        });
      }

      return newDelta;
    });
  }

  function handlePredictorRemovalsChange(newPredictors: string[]) {
    setDelta((prev) => {
      const newDelta = {
        ...prev,
        removals: newPredictors,
      };

      if (conversation?._id && action?.thread) {
        API.updateConversationSuggestions(conversation._id, {
          additions: undefined,
          removals: newPredictors,
          thread: action.thread,
        }).catch((error) => {
          console.error("Failed to send predictor removals to server:", error);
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

  return (
    <Modal
      open={externalOpen}
      onOpenChange={handleOpenChange}
      title={title}
      description={action.description}
      footer={footer}
      wrapperClassName="sm:h-screen sm:my-0"
      contentClassName="p-0"
    >
      <div className="flex flex-col sm:flex-row h-full overflow-hidden">
        <div className="flex-1 border-r p-4 overflow-y-auto overflow-x-hidden">
          {isKeywords && (
            <KeywordMergeSuggestions
              additions={Array.isArray(delta.additions) ? (delta.additions as string[]) : []}
              removals={Array.isArray(delta.removals) ? (delta.removals as string[]) : []}
              preview={previewKeywords}
              onAdditionsChange={handleKeywordAdditionsChange}
              onRemovalsChange={handleKeywordRemovalsChange}
              prettifier={prettifyKeyword}
            />
          )}

          {isFilters && (
            <FilterMergeSuggestions
              additions={filterAdditions}
              removals={filterRemovals}
              preview={previewFilters}
              filtersSchema={allFiltersSchema}
              onAdditionsChange={handleFilterAdditionsChange}
              onRemovalsChange={handleFilterRemovalsChange}
            />
          )}

          {isPredictors && (
            <PredictorMergeSuggestions
              additions={Array.isArray(delta.additions) ? (delta.additions as string[]) : []}
              removals={Array.isArray(delta.removals) ? (delta.removals as string[]) : []}
              preview={previewPredictors}
              options={predictorOptions}
              onAdditionsChange={handlePredictorAdditionsChange}
              onRemovalsChange={handlePredictorRemovalsChange}
              prettifier={(value) =>
                typeof value === "string" ? transformPredictorAttribute(value) : value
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

const toStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
};

export default ConversationActionModal;
