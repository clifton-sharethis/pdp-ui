import { useQuery } from "@tanstack/react-query";
import React, { useMemo } from "react";

import InstantKeywordsEditor, {
  KeywordValue,
} from "@/components/InstantKeywordsEditor";
import MergeSuggestionsLayout from "@/components/MergeSuggestionsLayout";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { API } from "@/lib/services/api";
import { ActionDelta } from "@/models/HistoryItem/Common";
import { PredictorAttribute } from "@/models/PredictorAttribute";

export interface PredictorMergeSuggestionsProps {
  thread?: string;
  currentPredictors?: string[];
  originalDelta?: ActionDelta;
  delta?: ActionDelta;
  onDeltaChange?: (delta: ActionDelta) => void;
  prettifier?: (value: React.ReactNode) => React.ReactNode;
}

const toStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
};

/**
 * Displays predictor merge suggestions with additions, removals, and preview sections.
 */
const PredictorMergeSuggestions: React.FC<PredictorMergeSuggestionsProps> = ({
  thread,
  currentPredictors = [],
  originalDelta = {},
  delta = {},
  onDeltaChange,
  prettifier,
}) => {
  const { data: conversation } = useCurrentConversation();

  const { data: predictorOptions } = useQuery({
    queryKey: ["predictors"],
    queryFn: () => API.getPredictorAttributes(""),
    select: (data) =>
      data?.map((item: PredictorAttribute) => ({
        label: item.transformed,
        value: item.original,
      })),
  });

  const additions = useMemo(
    () => toStringArray(delta.additions),
    [delta.additions]
  );

  const removals = useMemo(
    () => toStringArray(delta.removals),
    [delta.removals]
  );

  const preview = useMemo(() => {
    const current = toStringArray(currentPredictors);
    const afterRemovals = current.filter((pred) => !removals.includes(pred));
    const uniqueAdditions = additions.filter(
      (pred) => !afterRemovals.includes(pred)
    );
    return [...afterRemovals, ...uniqueAdditions];
  }, [currentPredictors, additions, removals]);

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
    const current = toStringArray(currentPredictors);

    // If current is empty and we only have additions, preview is redundant
    if (current.length === 0 && hasAdditions && !hasRemovals) {
      return false;
    }

    // Check if preview differs from current
    return JSON.stringify(current) !== JSON.stringify(preview);
  }, [currentPredictors, preview, hasAdditions, hasRemovals]);

  const previewMetadata = useMemo(() => {
    const current = toStringArray(currentPredictors);
    const currentSet = new Set(current);
    const metadata: Record<string, { selected: "to-add" | "to-remove" }> = {};

    preview.forEach((item) => {
      if (!currentSet.has(item)) {
        metadata[item] = { selected: "to-add" };
      }
    });

    return metadata;
  }, [currentPredictors, preview]);

  const handleAdditionsChange = (newPredictors: KeywordValue[]) => {
    const newDelta = {
      ...delta,
      additions: newPredictors,
    };
    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: newPredictors,
        removals: undefined,
        thread,
      }).catch((error) => {
        console.error("Failed to send predictor additions to server:", error);
      });
    }
  };

  const handleRemovalsChange = (newPredictors: KeywordValue[]) => {
    const newDelta = {
      ...delta,
      removals: newPredictors,
    };
    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: undefined,
        removals: newPredictors,
        thread,
      }).catch((error) => {
        console.error("Failed to send predictor removals to server:", error);
      });
    }
  };

  const handleUndo = (section: "additions" | "removals" | "preview") => {
    const newDelta = { ...delta };

    if (section === "additions") {
      newDelta.additions = originalDelta.additions || [];
    } else if (section === "removals") {
      newDelta.removals = originalDelta.removals || [];
    } else if (section === "preview") {
      newDelta.additions = originalDelta.additions || [];
      newDelta.removals = originalDelta.removals || [];
    }

    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions:
          section === "additions" || section === "preview"
            ? newDelta.additions
            : undefined,
        removals:
          section === "removals" || section === "preview"
            ? newDelta.removals
            : undefined,
        thread,
      }).catch((error) => {
        console.error("Failed to send undo to server:", error);
      });
    }
  };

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
          className="px-2 pr-0"
          addNewWrapperClassName="pr-4"
          keywords={additions}
          onChange={handleAdditionsChange}
          prettifier={prettifier}
          options={predictorOptions}
        />
      }
      removals={
        <InstantKeywordsEditor
          className="px-2 pr-0"
          keywords={removals}
          onChange={handleRemovalsChange}
          prettifier={prettifier}
          options={predictorOptions}
          hideAddNew
        />
      }
      preview={
        <InstantKeywordsEditor
          className="px-2 pr-0"
          keywords={preview}
          prettifier={prettifier}
          disabled
          keywordMetadata={previewMetadata}
        />
      }
    />
  );
};

export default PredictorMergeSuggestions;
