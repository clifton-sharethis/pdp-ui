import { useQuery } from "@tanstack/react-query";
import { MessagesSquare } from "lucide-react";
import React, { useMemo } from "react";

import Card from "@/components/Card";
import InstantKeywordsEditor from "@/components/InstantKeywordsEditor";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { API } from "@/lib/services/api";
import { ActionDelta } from "@/models/HistoryItem/Common";
import { PredictorAttribute } from "@/models/PredictorAttribute";

export interface PredictorMergeSuggestionsProps {
  thread?: string;
  currentPredictors?: string[];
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
    const uniqueAdditions = additions.filter((pred) => !afterRemovals.includes(pred));
    return [...afterRemovals, ...uniqueAdditions];
  }, [currentPredictors, additions, removals]);

  const hasAdditions = additions.length > 0;
  const hasRemovals = removals.length > 0;
  const hasPreview = preview.length > 0;

  const handleAdditionsChange = (newPredictors: string[]) => {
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

  const handleRemovalsChange = (newPredictors: string[]) => {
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

  if (!hasAdditions && !hasRemovals) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-neutral-300 max-w-sm mx-auto gap-3">
        <MessagesSquare className="w-12 h-12 opacity-50" />
        <p className="text-sm text-center">
          No suggestions available.
          <br />
          Use the chat to ask for changes.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-2">
      {hasAdditions && (
        <div className="min-h-0">
          <Card label="Additions" className="flex flex-col" contentClassName="min-h-0">
            <InstantKeywordsEditor
              keywords={additions}
              onChange={handleAdditionsChange}
              prettifier={prettifier}
              options={predictorOptions}
            />
          </Card>
        </div>
      )}

      {hasRemovals && (
        <div className="min-h-0">
          <Card label="Removals" className="flex flex-col" contentClassName="min-h-0">
            <InstantKeywordsEditor
              keywords={removals}
              onChange={handleRemovalsChange}
              prettifier={prettifier}
              options={predictorOptions}
              hideAddNew
            />
          </Card>
        </div>
      )}

      {hasPreview && (hasAdditions || hasRemovals) && (
        <div className="flex-1 min-h-0">
          <Card label="Preview" className="h-full flex flex-col" contentClassName="flex-1 min-h-0">
            <InstantKeywordsEditor
              keywords={preview}
              prettifier={prettifier}
              disabled
            />
          </Card>
        </div>
      )}
    </div>
  );
};

export default PredictorMergeSuggestions;
