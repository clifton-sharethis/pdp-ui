import { useQuery } from "@tanstack/react-query";
import React, { useMemo, useState } from "react";

import InstantKeywordsEditor, {
  KeywordValue,
} from "@/components/InstantKeywordsEditor";
import MergeSuggestionsLayout from "@/components/MergeSuggestionsLayout";
import Select from "@/components/Select";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { API } from "@/lib/services/api";
import { buildHierarchyPath } from "@/lib/taxonomyUtils";
import {
  ActionDelta,
  TaxonomyAudiencesSuggestion,
} from "@/models/HistoryItem/Common";
import { Taxonomy } from "@/models/Taxonomy";
import { useTaxonomiesQuery } from "@/queries/taxonomy";

export interface CloneTaxonomyAudienceSuggestionsProps {
  thread?: string;
  currentTaxonomyAudiences?: TaxonomyAudiencesSuggestion[];
  originalDelta?: ActionDelta;
  delta?: ActionDelta;
  onDeltaChange?: (delta: ActionDelta) => void;
}

/**
 * Displays taxonomy audience clone suggestions with taxonomy and audience selection.
 */
const CloneTaxonomyAudienceSuggestions: React.FC<
  CloneTaxonomyAudienceSuggestionsProps
> = ({
  thread,
  currentTaxonomyAudiences = [],
  originalDelta = {},
  delta = {},
  onDeltaChange,
}) => {
  // MARK: queries
  const { data: conversation } = useCurrentConversation();
  const { query: taxonomiesQuery } = useTaxonomiesQuery();

  const publicTaxonomiesQuery = useQuery({
    queryKey: ["public-taxonomies"],
    queryFn: () => API.getPublicTaxonomies(),
  });

  // MARK: state
  const [selectedTaxonomyId, setSelectedTaxonomyId] = useState<
    string | undefined
  >();

  // MARK: memos
  const additions = useMemo(
    () => toKeywordValueArray(delta.additions as TaxonomyAudiencesSuggestion[]),
    [delta.additions]
  );

  const removals = useMemo(
    () => toKeywordValueArray(delta.removals as TaxonomyAudiencesSuggestion[]),
    [delta.removals]
  );

  // Combine organization and public taxonomies
  const taxonomies = useMemo(() => {
    const organizationTaxonomies = taxonomiesQuery?.data?.items || [];
    const publicTaxonomies = publicTaxonomiesQuery?.data || [];
    return [...publicTaxonomies, ...organizationTaxonomies];
  }, [taxonomiesQuery?.data?.items, publicTaxonomiesQuery?.data]);

  // Get taxonomy options for the first select
  const taxonomyOptions = useMemo(() => {
    return taxonomies.map((taxonomy: Taxonomy) => ({
      label: taxonomy.name,
      value: taxonomy._id,
    }));
  }, [taxonomies]);

  const selectedTaxonomyOption = useMemo(() => {
    return taxonomyOptions.find((opt) => opt.value === selectedTaxonomyId);
  }, [taxonomyOptions, selectedTaxonomyId]);

  const selectedTaxonomy = useMemo(() => {
    return taxonomies.find((t: Taxonomy) => t._id === selectedTaxonomyId);
  }, [taxonomies, selectedTaxonomyId]);

  // Get audience nodes from the selected taxonomy
  const audienceNodes = useMemo(() => {
    if (!selectedTaxonomy?.nodes) return [];

    return Object.values(selectedTaxonomy.nodes)
      .filter((node) => node.conversationId)
      .map((node) => ({
        id: node.id,
        name: buildHierarchyPath(node, selectedTaxonomy.nodes),
        conversationId: node.conversationId,
      }));
  }, [selectedTaxonomy]);

  // Get audience options for the second select
  const audienceOptions = useMemo(() => {
    return audienceNodes.map((node) => ({
      label: node.name,
      value: node.conversationId || "",
    }));
  }, [audienceNodes]);

  // Get the selected audience option for the Select value
  const selectedAudienceOption = useMemo(() => {
    if (additions.length === 0) return undefined;
    const firstAddition = additions[0];
    if (typeof firstAddition === "string") return undefined;
    return audienceOptions.find((opt) => opt.value === firstAddition.value);
  }, [additions, audienceOptions]);

  // Calculate preview - show current audiences with additions/removals applied
  const preview = useMemo(() => {
    const current = toKeywordValueArray(currentTaxonomyAudiences);
    const afterRemovals = current.filter(
      (item) =>
        !removals.some((removal) => {
          const removalValue =
            typeof removal === "string" ? removal : removal.value;
          const itemValue = typeof item === "string" ? item : item.value;
          return removalValue === itemValue;
        })
    );
    const uniqueAdditions = additions.filter(
      (addition) =>
        !afterRemovals.some((item) => {
          const additionValue =
            typeof addition === "string" ? addition : addition.value;
          const itemValue = typeof item === "string" ? item : item.value;
          return additionValue === itemValue;
        })
    );
    return [...afterRemovals, ...uniqueAdditions];
  }, [currentTaxonomyAudiences, additions, removals]);

  const hasAdditions = additions.length > 0;
  const hasRemovals = removals.length > 0;
  const hasPreview = preview.length > 0;
  const shouldShowPreview = hasPreview && hasAdditions;

  const canUndoAdditions = useMemo(() => {
    return (
      hasAdditions &&
      JSON.stringify(additions) !==
        JSON.stringify(
          toKeywordValueArray(
            originalDelta.additions as TaxonomyAudiencesSuggestion[]
          )
        )
    );
  }, [additions, originalDelta.additions, hasAdditions]);

  const canUndoRemovals = useMemo(() => {
    return (
      hasRemovals &&
      JSON.stringify(removals) !==
        JSON.stringify(
          toKeywordValueArray(
            originalDelta.removals as TaxonomyAudiencesSuggestion[]
          )
        )
    );
  }, [removals, originalDelta.removals, hasRemovals]);

  // MARK: handlers
  const handleTaxonomyChange = (
    option: { label: string; value: string } | null
  ) => {
    const taxonomyId = option?.value;
    setSelectedTaxonomyId(taxonomyId);
  };

  const handleAdditionsChange = (newAudiences: KeywordValue[]) => {
    const taxonomyAudiences = convertToTaxonomyAudiences(newAudiences);

    const newDelta = {
      ...delta,
      additions: taxonomyAudiences,
    };
    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: taxonomyAudiences,
        removals: undefined,
        thread,
      }).catch((error) => {
        console.error(
          "Failed to send taxonomy audience additions to server:",
          error
        );
      });
    }
  };

  const handleRemovalsChange = (newAudiences: KeywordValue[]) => {
    const taxonomyAudiences = convertToTaxonomyAudiences(newAudiences);

    const newDelta = {
      ...delta,
      removals: taxonomyAudiences,
    };
    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: undefined,
        removals: taxonomyAudiences,
        thread,
      }).catch((error) => {
        console.error(
          "Failed to send taxonomy audience removals to server:",
          error
        );
      });
    }
  };

  const handleUndo = (section: "additions" | "removals") => {
    const newDelta = { ...delta };

    if (section === "additions") {
      newDelta.additions = originalDelta.additions || [];
    } else if (section === "removals") {
      newDelta.removals = originalDelta.removals || [];
    }

    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: section === "additions" ? newDelta.additions : undefined,
        removals: section === "removals" ? newDelta.removals : undefined,
        thread,
      }).catch((error) => {
        console.error("Failed to send undo to server:", error);
      });
    }
  };

  // MARK: render
  return (
    <MergeSuggestionsLayout
      hasAdditions={hasAdditions}
      hasRemovals={hasRemovals}
      hasPreview={shouldShowPreview}
      additionsCount={additions.length}
      removalsCount={removals.length}
      previewCount={preview.length}
      onUndo={handleUndo}
      canUndoAdditions={canUndoAdditions}
      canUndoRemovals={canUndoRemovals}
      additions={
        <InstantKeywordsEditor
          className="px-2 pr-0"
          addNewWrapperClassName="pr-4"
          keywords={additions}
          onChange={handleAdditionsChange}
          customAddNew={
            <div className="flex gap-2">
              {/* Taxonomy Selection */}
              <div className="flex-1">
                <Select
                  value={selectedTaxonomyOption}
                  onChange={handleTaxonomyChange}
                  options={taxonomyOptions}
                  placeholder="Choose a taxonomy..."
                  className="w-full"
                />
              </div>

              {/* Audience Selection */}
              {selectedTaxonomyId && (
                <div className="flex-1">
                  <Select
                    value={selectedAudienceOption}
                    onChange={(
                      option: { label: string; value: string } | null
                    ) => {
                      if (!option) {
                        return;
                      }
                      // Add the selected audience to additions
                      const newAddition = {
                        label: option.label,
                        value: option.value,
                      };
                      handleAdditionsChange([...additions, newAddition]);

                      // Clear both selects
                      setSelectedTaxonomyId(undefined);
                    }}
                    options={audienceOptions}
                    placeholder="Choose an audience..."
                    className="w-full"
                    searchable
                  />
                </div>
              )}
            </div>
          }
        />
      }
      removals={
        <InstantKeywordsEditor
          className="px-2 pr-0"
          keywords={removals}
          onChange={handleRemovalsChange}
          hideAddNew
        />
      }
      preview={
        <InstantKeywordsEditor className="px-0" keywords={preview} readOnly />
      }
    />
  );
};

// MARK: pure functions
/**
 * Converts taxonomy audiences from backend format {_id, name}[] to UI format KeywordValue[]
 */
const toKeywordValueArray = (
  value: TaxonomyAudiencesSuggestion[] | undefined
): KeywordValue[] => {
  if (!Array.isArray(value)) return [];

  return value.map((item) => ({
    label: item.name,
    value: item._id,
  }));
};

/**
 * Converts KeywordValue[] from UI format to backend format {_id, name}[]
 */
const convertToTaxonomyAudiences = (
  keywordValues: KeywordValue[]
): TaxonomyAudiencesSuggestion[] => {
  return keywordValues
    .filter(
      (item): item is { label: string; value: string } =>
        typeof item !== "string"
    )
    .map((item) => ({
      _id: item.value,
      name: item.label,
    }));
};

export default CloneTaxonomyAudienceSuggestions;
