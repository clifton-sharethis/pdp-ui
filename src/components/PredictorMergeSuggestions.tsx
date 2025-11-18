import { MessagesSquare } from "lucide-react";
import React from "react";

import Card from "@/components/Card";
import InstantKeywordsEditor from "@/components/InstantKeywordsEditor";
import { Option } from "@/components/MinimalSelect";

export interface PredictorMergeSuggestionsProps {
  additions?: string[];
  removals?: string[];
  preview?: string[];
  options?: Option[];
  onAdditionsChange?: (predictors: string[]) => void;
  onRemovalsChange?: (predictors: string[]) => void;
  prettifier?: (value: React.ReactNode) => React.ReactNode;
}

/**
 * Displays predictor merge suggestions with additions, removals, and preview sections.
 */
const PredictorMergeSuggestions: React.FC<PredictorMergeSuggestionsProps> = ({
  additions = [],
  removals = [],
  preview = [],
  options,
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
              onChange={onAdditionsChange}
              prettifier={prettifier}
              options={options}
            />
          </Card>
        </div>
      )}

      {hasRemovals && (
        <div className="min-h-0">
          <Card label="Removals" className="flex flex-col" contentClassName="min-h-0">
            <InstantKeywordsEditor
              keywords={removals}
              onChange={onRemovalsChange}
              prettifier={prettifier}
              options={options}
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
