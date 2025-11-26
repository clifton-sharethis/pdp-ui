import React, { useEffect, useMemo, useRef, useState } from "react";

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
  // MARK: resources
  const keywordSizesCacheRef = useRef<Record<string, number>>({});

  // MARK: queries
  const { data: conversation } = useCurrentConversation();

  // MARK: state
  const [keywordSizes, setKeywordSizes] = useState<Record<string, number>>({});
  const [loadingSizes, setLoadingSizes] = useState(false);

  // MARK: memos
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

  // MARK: effects
  useEffect(
    function fetchKeywordSizesForAllSections() {
      if (!conversation?._id) {
        return;
      }

      const allKeywords = Array.from(
        new Set([...additions, ...removals, ...preview])
      );

      if (allKeywords.length === 0) {
        return;
      }

      const keywordsToFetch = allKeywords.filter(
        (keyword) => !(keyword in keywordSizesCacheRef.current)
      );

      if (keywordsToFetch.length === 0) {
        const cachedSizes: Record<string, number> = {};
        allKeywords.forEach((keyword) => {
          if (keyword in keywordSizesCacheRef.current) {
            cachedSizes[keyword] = keywordSizesCacheRef.current[keyword];
          }
        });
        setKeywordSizes(cachedSizes);
        return;
      }

      setLoadingSizes(true);
      API.getKeywordSizes(conversation._id, keywordsToFetch)
        .then((response) => {
          Object.entries(response.sizes).forEach(([keyword, size]) => {
            keywordSizesCacheRef.current[keyword] = size;
          });

          const allSizes: Record<string, number> = {};
          allKeywords.forEach((keyword) => {
            if (keyword in keywordSizesCacheRef.current) {
              allSizes[keyword] = keywordSizesCacheRef.current[keyword];
            }
          });
          setKeywordSizes(allSizes);
        })
        .catch((error) => {
          console.error("Failed to fetch keyword sizes:", error);
        })
        .finally(() => {
          setLoadingSizes(false);
        });
    },
    [conversation?._id, additions, removals, preview]
  );

  // MARK: handlers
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

  // MARK: render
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
          keywordSizes={keywordSizes}
          loadingSizes={loadingSizes}
        />
      }
      removals={
        <InstantKeywordsEditor
          className="px-2 pr-0"
          keywords={removals}
          onChange={handleRemovalsChange}
          prettifier={prettifier}
          hideAddNew
          keywordSizes={keywordSizes}
          loadingSizes={loadingSizes}
        />
      }
      preview={
        <InstantKeywordsEditor
          className="px-2 pr-0"
          keywords={preview}
          prettifier={prettifier}
          readOnly
          keywordSizes={keywordSizes}
          loadingSizes={loadingSizes}
        />
      }
    />
  );
};

export default KeywordMergeSuggestions;

// MARK: pure functions
/**
 * Converts an unknown value to a string array.
 * Handles arrays, empty objects, and undefined/null values.
 */
const toStringArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }
  // Handle empty objects or undefined/null
  if (!value || typeof value !== "object" || Object.keys(value).length === 0) {
    return [];
  }
  // If it's an object with values, we're not expecting this for keywords
  // but return empty to avoid breaking
  return [];
};
