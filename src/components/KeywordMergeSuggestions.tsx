import React, { useEffect, useMemo, useRef } from "react";

import InstantKeywordsEditor, {
  KeywordValue,
} from "@/components/InstantKeywordsEditor";
import MergeSuggestionsLayout from "@/components/MergeSuggestionsLayout";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { useKeywordSizes } from "@/hooks/useKeywordSizes";
import { API } from "@/lib/services/api";
import { ActionDelta } from "@/models/HistoryItem/Common";

export interface KeywordMergeSuggestionsProps {
  thread?: string;
  currentKeywords?: string[];
  originalDelta?: ActionDelta;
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
  originalDelta = {},
  delta = {},
  onDeltaChange,
  prettifier,
}) => {
  // MARK: queries
  const { data: conversation } = useCurrentConversation();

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

  const allKeywords = useMemo(
    () => Array.from(new Set([...additions, ...removals, ...preview])),
    [additions, removals, preview]
  );

  const {
    keywordSizes,
    loadingSizes,
    invalidate: invalidateKeywordSizes,
  } = useKeywordSizes(allKeywords);

  // Track if this is the initial mount to avoid invalidating on first render
  const isInitialMount = useRef(true);

  // Invalidate keyword sizes when allKeywords changes (after re-render with new delta)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    invalidateKeywordSizes();
  }, [allKeywords, invalidateKeywordSizes]);

  const hasAdditions = additions.length > 0;
  const hasRemovals = removals.length > 0;

  const canUndoAdditions = useMemo(() => {
    return (
      hasAdditions &&
      JSON.stringify(additions) !==
        JSON.stringify(originalDelta.additions || [])
    );
  }, [additions, originalDelta.additions, hasAdditions]);

  const canUndoRemovals = useMemo(() => {
    return (
      hasRemovals &&
      JSON.stringify(removals) !== JSON.stringify(originalDelta.removals || [])
    );
  }, [removals, originalDelta.removals, hasRemovals]);

  const hasPreview = useMemo(() => {
    const current = toStringArray(currentKeywords);

    // If current is empty and we only have additions, preview is redundant
    if (current.length === 0 && hasAdditions && !hasRemovals) {
      return false;
    }

    // Check if preview differs from current
    return JSON.stringify(current) !== JSON.stringify(preview);
  }, [currentKeywords, preview, hasAdditions, hasRemovals]);

  const previewMetadata = useMemo(() => {
    const current = toStringArray(currentKeywords);
    const currentSet = new Set(current);
    const metadata: Record<string, { selected: "to-add" | "to-remove" }> = {};

    preview.forEach((item) => {
      if (!currentSet.has(item)) {
        metadata[item] = { selected: "to-add" };
      }
    });

    return metadata;
  }, [currentKeywords, preview]);

  // MARK: handlers
  const handleAdditionsChange = (newKeywords: KeywordValue[]) => {
    const keywordStrings = keywordValuesToStrings(newKeywords);
    const newDelta = {
      ...delta,
      additions: keywordStrings,
    };
    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: keywordStrings,
        removals: undefined,
        thread,
      }).catch((error) => {
        console.error("Failed to send keyword additions to server:", error);
      });
    }
  };

  const handleRemovalsChange = (newKeywords: KeywordValue[]) => {
    const keywordStrings = keywordValuesToStrings(newKeywords);
    const newDelta = {
      ...delta,
      removals: keywordStrings,
    };
    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: undefined,
        removals: keywordStrings,
        thread,
      }).catch((error) => {
        console.error("Failed to send keyword removals to server:", error);
      });
    }
  };

  const handleUndo = (section: "additions" | "removals" | "preview") => {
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
      hasPreview={hasPreview}
      additionsCount={additions.length}
      removalsCount={removals.length}
      previewCount={preview.length}
      onUndo={handleUndo}
      canUndoAdditions={canUndoAdditions}
      canUndoRemovals={canUndoRemovals}
      additions={
        <InstantKeywordsEditor
          keywords={additions}
          onChange={handleAdditionsChange}
          prettifier={prettifier}
          keywordSizes={keywordSizes}
          loadingSizes={loadingSizes}
        />
      }
      removals={
        <InstantKeywordsEditor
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
          keywords={preview}
          prettifier={prettifier}
          readOnly
          keywordSizes={keywordSizes}
          loadingSizes={loadingSizes}
          keywordMetadata={previewMetadata}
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

/**
 * Converts KeywordValue array to string array.
 * Extracts the value property from KeywordItem objects.
 */
const keywordValuesToStrings = (keywords: KeywordValue[]): string[] => {
  return keywords.map((kw) => (typeof kw === "string" ? kw : kw.value));
};
