import { MessagesSquare } from "lucide-react";
import React from "react";

import Card from "@/components/Card";
import InstantKeywordsEditor from "@/components/InstantKeywordsEditor";

export interface KeywordMergeSuggestionsProps {
  additions?: string[];
  removals?: string[];
  preview?: string[];
  onAdditionsChange?: (keywords: string[]) => void;
  onRemovalsChange?: (keywords: string[]) => void;
  prettifier?: (value: React.ReactNode) => React.ReactNode;
}

/**
 * Displays keyword merge suggestions with additions, removals, and preview sections.
 */
const KeywordMergeSuggestions: React.FC<KeywordMergeSuggestionsProps> = ({
  additions = [],
  removals = [],
  preview = [],
  onAdditionsChange,
  onRemovalsChange,
  prettifier,
}) => {
  const hasAdditions = additions.length > 0;
  const hasRemovals = removals.length > 0;
  const hasPreview = preview.length > 0;

  if (!hasAdditions && !hasRemovals) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-neutral-300 max-w-sm mx-auto gap-3">
        <MessagesSquare className="w-12 h-12 opacity-50" />
        <p className="text-sm text-center">
          No suggestions yet. Use the chat and be specific about what you'd
          like to do.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-2">
      {hasAdditions && (
        <div className="flex-1 min-h-0">
          <Card label="Additions" className="h-full flex flex-col" contentClassName="flex-1 min-h-0">
            <InstantKeywordsEditor
              keywords={additions}
              onChange={onAdditionsChange}
              prettifier={prettifier}
            />
          </Card>
        </div>
      )}

      {hasRemovals && (
        <div className="flex-1 min-h-0">
          <Card label="Removals" className="h-full flex flex-col" contentClassName="flex-1 min-h-0">
            <InstantKeywordsEditor
              keywords={removals}
              onChange={onRemovalsChange}
              prettifier={prettifier}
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

export default KeywordMergeSuggestions;
