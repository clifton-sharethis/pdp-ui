import { MessagesSquare, Undo2 } from "lucide-react";
import React from "react";

import Card from "@/components/Card";
import { SectionHeaderAction } from "@/components/SectionHeader";
import { cn } from "@/lib/utils";

export interface MergeSuggestionsLayoutProps {
  hasAdditions?: boolean;
  hasRemovals?: boolean;
  hasPreview?: boolean;
  additions?: React.ReactNode;
  removals?: React.ReactNode;
  preview?: React.ReactNode;
  onUndo?: (section: "additions" | "removals") => void;
  canUndoAdditions?: boolean;
  canUndoRemovals?: boolean;
}

/**
 * Shared layout for merge suggestions that shows additions, removals, and preview sections.
 */
const MergeSuggestionsLayout: React.FC<MergeSuggestionsLayoutProps> = ({
  hasAdditions: hasAdditionsProp,
  hasRemovals: hasRemovalsProp,
  hasPreview: hasPreviewProp,
  additions,
  removals,
  preview,
  onUndo,
  canUndoAdditions = true,
  canUndoRemovals = true,
}) => {
  const hasAdditions = hasAdditionsProp ?? Boolean(additions);
  const hasRemovals = hasRemovalsProp ?? Boolean(removals);
  const hasPreview = hasPreviewProp ?? Boolean(preview);

  const activeCount = [hasAdditions, hasRemovals, hasPreview].filter(
    Boolean
  ).length;

  const defaultThreeColumn = activeCount === 3;

  const additionsGrow = defaultThreeColumn ? 2 : 1;
  const removalsGrow = 1;
  const previewGrow = defaultThreeColumn ? 2 : 1;

  const shouldDistribute = activeCount > 1;

  const sections: Array<{
    key: string;
    content: React.ReactNode;
    grow: number;
  }> = [];

  if (hasAdditions) {
    sections.push({
      key: "additions",
      content: additions ?? null,
      grow: additionsGrow,
    });
  }

  if (hasRemovals) {
    sections.push({
      key: "removals",
      content: removals ?? null,
      grow: removalsGrow,
    });
  }

  if (hasPreview) {
    sections.push({
      key: "preview",
      content: preview ?? null,
      grow: previewGrow,
    });
  }

  const hasAnySectionDefined = hasAdditions || hasRemovals || hasPreview;

  if (sections.length === 0 && !hasAnySectionDefined) {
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
      {sections.map(({ key, content, grow }) => {
        const wrapperFlexGrow = shouldDistribute ? grow : 1;
        const shouldShrink = shouldDistribute && activeCount === 3 && grow <= 1;
        const cardClassName = ["flex flex-col min-h-0 h-full"]
          .filter(Boolean)
          .join(" ");

        const contentClassName = ["flex-1 min-h-0 overflow-y-auto pt-2 mt-0"]
          .filter(Boolean)
          .join(" ");

        const canUndo =
          key === "additions"
            ? canUndoAdditions
            : key === "removals"
              ? canUndoRemovals
              : false;

        const actions: SectionHeaderAction[] =
          onUndo && key !== "preview"
            ? [
                {
                  id: "undo",
                  icon: <Undo2 className="w-4 h-4" />,
                  tooltip: "Undo changes",
                  variant: "ghost",
                  disabled: !canUndo,
                  onClick: () => onUndo(key as "additions" | "removals"),
                },
              ]
            : [];

        return (
          <div
            key={key}
            className="min-h-0 flex flex-col"
            style={
              shouldShrink
                ? { flex: "0 0 auto" }
                : { flexGrow: wrapperFlexGrow, flexBasis: 0 }
            }
          >
            <Card
              label={key.charAt(0).toUpperCase() + key.slice(1)}
              className={cardClassName}
              contentClassName={cn(contentClassName)}
              actions={actions}
            >
              {content}
            </Card>
          </div>
        );
      })}
    </div>
  );
};

export default MergeSuggestionsLayout;
