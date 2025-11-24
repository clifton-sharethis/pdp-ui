import { MessagesSquare } from "lucide-react";
import React, { useMemo } from "react";

import Card from "@/components/Card";
import InstantKeywordsEditor from "@/components/InstantKeywordsEditor";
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
          <Card
            label="Additions"
            className="flex flex-col"
            contentClassName="min-h-0"
          >
            <InstantKeywordsEditor
              keywords={additions}
              onChange={handleAdditionsChange}
              prettifier={prettifier}
            />
          </Card>
        </div>
      )}

      {hasRemovals && (
        <div className="min-h-0">
          <Card
            label="Removals"
            className="flex flex-col"
            contentClassName="min-h-0"
          >
            <InstantKeywordsEditor
              keywords={removals}
              onChange={handleRemovalsChange}
              prettifier={prettifier}
              hideAddNew
            />
          </Card>
        </div>
      )}

      {hasPreview && (hasAdditions || hasRemovals) && (
        <div className="flex-1 min-h-0">
          <Card
            label="Preview"
            className="h-full flex flex-col"
            contentClassName="flex-1 min-h-0"
          >
            <InstantKeywordsEditor
              keywords={preview}
              prettifier={prettifier}
              readOnly
            />
          </Card>
        </div>
      )}
    </div>
  );
};

export default KeywordMergeSuggestions;
