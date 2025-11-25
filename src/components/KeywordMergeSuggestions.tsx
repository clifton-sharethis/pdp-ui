import React, { useMemo } from "react";

import InstantKeywordsEditor from "@/components/InstantKeywordsEditor";
import MergeSuggestionsLayout from "@/components/MergeSuggestionsLayout";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { API } from "@/lib/services/api";
import { ActionDelta } from "@/models/HistoryItem/Common";

export interface KeywordMergeSuggestionsProps {
  thread?: string;
  currentKeywords?: string[];
  delta?: ActionDelta;
  onDeltaChange?: (delta: ActionDelta) => void;
  prettifier?: (value: React.ReactNode) => React.ReactNode;
}

const toStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
};

/**
 * Displays keyword merge suggestions with additions, removals, and preview sections.
 */
const KeywordMergeSuggestions: React.FC<KeywordMergeSuggestionsProps> = ({
  thread,
  currentKeywords = [],
  delta = {},
  onDeltaChange,
  prettifier,
}) => {
  const { data: conversation } = useCurrentConversation();
  const additions = useMemo(
    () => toStringArray(delta.additions),
    [delta.additions]
  );

  const removals = useMemo(
    () => toStringArray(delta.removals),
    [delta.removals]
  );

  const preview = useMemo(() => {
    const current = toStringArray(currentKeywords);
    const afterRemovals = current.filter((kw) => !removals.includes(kw));
    const uniqueAdditions = additions.filter(
      (kw) => !afterRemovals.includes(kw)
    );
    return [...afterRemovals, ...uniqueAdditions];
  }, [currentKeywords, additions, removals]);

  const hasAdditions = additions.length > 0;
  const hasRemovals = removals.length > 0;
  const hasPreview = preview.length > 0;
  const shouldShowPreview = hasPreview && (hasAdditions || hasRemovals);

  const handleAdditionsChange = (newKeywords: string[]) => {
    const newDelta = {
      ...delta,
      additions: newKeywords,
    };
    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: newKeywords,
        removals: undefined,
        thread,
      }).catch((error) => {
        console.error("Failed to send keyword additions to server:", error);
      });
    }
  };

  const handleRemovalsChange = (newKeywords: string[]) => {
    const newDelta = {
      ...delta,
      removals: newKeywords,
    };
    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: undefined,
        removals: newKeywords,
        thread,
      }).catch((error) => {
        console.error("Failed to send keyword removals to server:", error);
      });
    }
  };

  return (
    <MergeSuggestionsLayout
      hasAdditions={hasAdditions}
      hasRemovals={hasRemovals}
      hasPreview={shouldShowPreview}
      additions={
        <InstantKeywordsEditor
          className="px-2 pr-0"
          addNewWrapperClassName="pr-4"
          keywords={additions}
          onChange={handleAdditionsChange}
          prettifier={prettifier}
        />
      }
      removals={
        <InstantKeywordsEditor
          className="px-2 pr-0"
          keywords={removals}
          onChange={handleRemovalsChange}
          prettifier={prettifier}
          hideAddNew
        />
      }
      preview={
        <InstantKeywordsEditor
          className="px-2 pr-0"
          keywords={preview}
          prettifier={prettifier}
          readOnly
        />
      }
    />
  );
};

export default KeywordMergeSuggestions;
