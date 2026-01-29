import React, { useEffect, useMemo, useRef } from "react";

import ExcludedKeywordsSection from "@/components/ExcludedKeywordsSection";
import InstantKeywordsEditor, {
  KeywordValue,
} from "@/components/InstantKeywordsEditor";
import MergeSuggestionsLayout from "@/components/MergeSuggestionsLayout";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { useKeywordSizes } from "@/hooks/useKeywordSizes";
import { mergeKeywords } from "@/lib/keywordUtils";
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
  const rawAdditions = useMemo(
    () => toStringArray(delta.additions),
    [delta.additions]
  );

  const removals = useMemo(
    () => toStringArray(delta.removals),
    [delta.removals]
  );

  const rawPreview = useMemo(() => {
    const current = toStringArray(currentKeywords);
    const afterRemovals = current.filter((kw) => !removals.includes(kw));
    return mergeKeywords(afterRemovals, rawAdditions);
  }, [currentKeywords, rawAdditions, removals]);

  const allKeywords = useMemo(
    () => Array.from(new Set([...rawAdditions, ...removals, ...rawPreview])),
    [rawAdditions, removals, rawPreview]
  );

  const { keywordSizes, loadingSizes } = useKeywordSizes(allKeywords);

  const { additions, excludedAdditions } = useMemo(() => {
    // Only filter when sizes are loaded and available
    if (loadingSizes || !keywordSizes) {
      return { additions: rawAdditions, excludedAdditions: [] };
    }

    // Separate keywords into valid (size > 0) and excluded (size = 0)
    const valid: string[] = [];
    const excluded: string[] = [];

    rawAdditions.forEach((keyword) => {
      const size = keywordSizes[keyword];
      if (size === 0) {
        excluded.push(keyword);
      } else {
        valid.push(keyword);
      }
    });

    return { additions: valid, excludedAdditions: excluded };
  }, [rawAdditions, keywordSizes, loadingSizes]);

  const preview = rawPreview;

  const lastSyncedAdditions = useRef<string[]>([]);

  useEffect(() => {
    // Only sync when sizes are loaded and additions differ from what's in delta
    if (!loadingSizes && keywordSizes) {
      const additionsKey = JSON.stringify(additions);
      const lastSyncedKey = JSON.stringify(lastSyncedAdditions.current);

      // Only update if additions changed and differ from rawAdditions (filtering occurred)
      if (
        additionsKey !== lastSyncedKey &&
        JSON.stringify(additions) !== JSON.stringify(rawAdditions)
      ) {
        lastSyncedAdditions.current = additions;

        const newDelta = {
          ...delta,
          additions: additions,
        };
        onDeltaChange?.(newDelta);
      }
    }
  }, [
    additions,
    rawAdditions,
    loadingSizes,
    keywordSizes,
    delta,
    onDeltaChange,
  ]);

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
      additionsCount={additions.length}
      removalsCount={removals.length}
      previewCount={preview.length}
      onUndo={handleUndo}
      canUndoAdditions={canUndoAdditions}
      canUndoRemovals={canUndoRemovals}
      additions={
        <>
          <InstantKeywordsEditor
            keywords={additions}
            onChange={handleAdditionsChange}
            prettifier={prettifier}
            keywordSizes={keywordSizes}
            loadingSizes={loadingSizes}
          />
          {excludedAdditions.length > 0 && (
            <div className="mt-3">
              <ExcludedKeywordsSection
                excluded={excludedAdditions.map((value) => ({ value }))}
                prettifier={prettifier}
                keywordSizes={keywordSizes}
                loadingSizes={loadingSizes}
              />
            </div>
          )}
        </>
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
