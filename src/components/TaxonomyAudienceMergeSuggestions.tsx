import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useMemo, useState } from "react";

import ActionBadge from "@/components/ActionBadge";
import MergeSuggestionsLayout from "@/components/MergeSuggestionsLayout";
import SectionHeader from "@/components/SectionHeader";
import ShowMorePanel from "@/components/ShowMorePanel";
import SingleFilterEditor from "@/components/SingleFilterEditor";
import SimpleTooltip from "@/components/SimpleTooltip";
import Button from "@/components/ui/ShadcnButton";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { calculateMergePreview } from "@/lib/audienceMergeUtils";
import {
  createFilterOptions,
  getFilterDisplayValues,
  getFilterLabel,
} from "@/lib/filterUtils";
import { prettifyKeyword } from "@/lib/keywordUtils";
import { transformPredictorAttribute } from "@/lib/predictors";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { CustomAttributeFilter } from "@/models/Audience";
import {
  ActionDelta,
  TaxonomyAudiencesSuggestion,
} from "@/models/HistoryItem/Common";

export interface TaxonomyAudienceMergeSuggestionsProps {
  delta?: ActionDelta;
  onTaxonomyAudienceSelect?: (conversationId: string | undefined) => void;
}

/**
 * Displays taxonomy audience merge suggestions with additions and preview.
 */
const TaxonomyAudienceMergeSuggestions: React.FC<
  TaxonomyAudienceMergeSuggestionsProps
> = ({ delta = {}, onTaxonomyAudienceSelect }) => {
  // MARK: queries
  const { data: conversation } = useCurrentConversation();

  // MARK: state
  const [selectedSuggestionId, setSelectedSuggestionId] = useState<
    string | undefined
  >();

  // MARK: memos
  const currentAdditions = useMemo(
    () => (delta.additions as TaxonomyAudiencesSuggestion[]) || [],
    [delta.additions]
  );

  const hasAdditions = useMemo(
    () => currentAdditions.length > 0,
    [currentAdditions]
  );

  const selectedSuggestion = useMemo(() => {
    const suggestion = currentAdditions.find(
      (s) => s._id === selectedSuggestionId
    );
    return suggestion;
  }, [currentAdditions, selectedSuggestionId]);


  // MARK: queries
  const taxonomyConversationQuery = useQuery({
    queryKey: [
      "taxonomy-conversation",
      selectedSuggestion?.taxonomy?._id,
      selectedSuggestion?.taxonomy?.nodeId,
    ],
    queryFn: () =>
      API.getConversationFromTaxonomyNode(
        selectedSuggestion!.taxonomy!._id,
        selectedSuggestion!.taxonomy!.nodeId
      ),
    enabled: !!(
      selectedSuggestion?.taxonomy?._id && selectedSuggestion?.taxonomy?.nodeId
    ),
  });

  // MARK: memos 2
  const selectedAudience = useMemo(
    () => taxonomyConversationQuery.data?.audience,
    [taxonomyConversationQuery.data]
  );

  const mergePreview = useMemo(() => {
    if (!selectedAudience || !conversation?.audience) {
      return { newKeywords: [], newFilters: {}, newPredictors: [] };
    }
    return calculateMergePreview(conversation.audience, selectedAudience);
  }, [conversation?.audience, selectedAudience]);

  const hasPreviewData = useMemo(
    () =>
      mergePreview.newKeywords.length > 0 ||
      mergePreview.newPredictors.length > 0 ||
      Object.keys(mergePreview.newFilters).length > 0,
    [mergePreview]
  );

  // MARK: effects
  useEffect(
    function notifyParentOfSelectedTaxonomyConversation() {
      if (taxonomyConversationQuery.data?._id) {
        onTaxonomyAudienceSelect?.(taxonomyConversationQuery.data._id);
      }
    },
    [taxonomyConversationQuery.data?._id, onTaxonomyAudienceSelect]
  );

  // MARK: handlers
  const handleSuggestionSelect = (suggestionId: string) => {
    setSelectedSuggestionId(suggestionId);
    onTaxonomyAudienceSelect?.(undefined);
  };

  // MARK: render
  return (
    <MergeSuggestionsLayout
      hasAdditions={hasAdditions}
      hasRemovals={false}
      additionsCount={currentAdditions.length}
      previewCount={hasAdditions ? 1 : 0}
      additionsLabel="Suggested"
      additions={
        <div className="flex flex-col gap-1 px-2 w-full">
          {currentAdditions.map((suggestion) => (
            <SimpleTooltip
              key={suggestion._id}
              value={suggestion.name}
              side="right"
            >
              <Button
                variant="ghost"
                className={cn(
                  "justify-start w-full",
                  selectedSuggestionId === suggestion._id && "bg-accent"
                )}
                onClick={() => handleSuggestionSelect(suggestion._id)}
              >
                <span
                  className="block truncate w-full text-left"
                  style={{ direction: "rtl" }}
                >
                  {suggestion.name}
                </span>
              </Button>
            </SimpleTooltip>
          ))}
        </div>
      }
      preview={
        !selectedSuggestionId ? (
          <div className="text-sm text-neutral-300 px-2">
            Select a suggestion to see preview
          </div>
        ) : !selectedSuggestion?.taxonomy?._id ||
          !selectedSuggestion?.taxonomy?.nodeId ? (
          <div className="text-sm text-red-400 px-2">
            Error: Taxonomy reference missing for this suggestion. Please select
            a taxonomy audience using the selectors below.
          </div>
        ) : taxonomyConversationQuery.isLoading ? (
          <div className="text-sm text-neutral-300 px-2">
            Loading preview...
          </div>
        ) : !hasPreviewData ? (
          <div className="text-sm text-neutral-300 px-2">
            No new data to add. This audience definition is already included in
            your conversation.
          </div>
        ) : (
          <div className="flex flex-col gap-4 px-2">
            {/* New Keywords Section */}
            {mergePreview.newKeywords.length > 0 && (
              <div className="space-y-2">
                <SectionHeader
                  variant="secondary"
                  label="New Keywords"
                  statusText={`${mergePreview.newKeywords.length} to add`}
                />
                <ShowMorePanel
                  items={mergePreview.newKeywords}
                  renderItem={(keyword) => (
                    <ActionBadge
                      key={keyword}
                      variant="suggested"
                      selected="to-add"
                      readOnly
                    >
                      {prettifyKeyword(keyword)}
                    </ActionBadge>
                  )}
                />
              </div>
            )}

            {/* New Predictors Section */}
            {mergePreview.newPredictors.length > 0 && (
              <div className="space-y-2">
                <SectionHeader
                  variant="secondary"
                  label="New Predictors"
                  statusText={`${mergePreview.newPredictors.length} to add`}
                />
                <ShowMorePanel
                  items={mergePreview.newPredictors}
                  renderItem={(predictor) => (
                    <ActionBadge
                      key={predictor}
                      variant="suggested"
                      selected="to-add"
                      readOnly
                    >
                      {transformPredictorAttribute(predictor)}
                    </ActionBadge>
                  )}
                />
              </div>
            )}

            {/* New Filters Section */}
            {Object.keys(mergePreview.newFilters).length > 0 && (
              <div className="space-y-2">
                <SectionHeader
                  variant="secondary"
                  label="New Filters"
                  statusText={`${Object.keys(mergePreview.newFilters).length} filter${
                    Object.keys(mergePreview.newFilters).length > 1 ? "s" : ""
                  }`}
                />
                <div className="flex flex-wrap gap-2">
                  {Object.entries(mergePreview.newFilters).map(
                    ([filterKey, values]) => {
                      const displayValues = getFilterDisplayValues(
                        filterKey,
                        values as string[] | CustomAttributeFilter[]
                      );
                      const options = createFilterOptions(
                        filterKey,
                        values as string[] | CustomAttributeFilter[]
                      );

                      return (
                        <SingleFilterEditor
                          key={filterKey}
                          schema={{
                            key: filterKey,
                            label: getFilterLabel(filterKey),
                            options,
                          }}
                          value={displayValues}
                          readOnly
                          emptyText="No filters"
                          skipConfirmation
                        />
                      );
                    }
                  )}
                </div>
              </div>
            )}
          </div>
        )
      }
    />
  );
};

export default TaxonomyAudienceMergeSuggestions;
