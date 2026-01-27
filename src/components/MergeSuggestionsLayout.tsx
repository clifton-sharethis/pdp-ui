import { MessagesSquare, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/Badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/Accordion";
import { cn } from "@/lib/utils";

export interface MergeSuggestionsLayoutProps {
  hasAdditions?: boolean;
  hasRemovals?: boolean;
  additions?: React.ReactNode;
  removals?: React.ReactNode;
  preview?: React.ReactNode;
  additionsCount?: number;
  removalsCount?: number;
  previewCount?: number;
  additionsLabel?: string;
  removalsLabel?: string;
  previewLabel?: string;
  onUndo?: (section: "additions" | "removals") => void;
  canUndoAdditions?: boolean;
  canUndoRemovals?: boolean;
}

interface SuggestionPanelProps {
  value: string;
  label: string;
  count: number;
  children: React.ReactNode;
  onUndo?: () => void;
  canUndo?: boolean;
}

const SuggestionPanel: React.FC<SuggestionPanelProps> = ({
  value,
  label,
  count,
  children,
  onUndo,
  canUndo = true,
}) => {
  return (
    <AccordionItem value={value}>
      <AccordionTrigger className="px-4 py-3 text-base font-medium hover:no-underline bg-white border-b">
        <div className="flex items-center justify-between w-full pr-2">
          <div className="flex items-center gap-2">
            <span>{label}</span>
            <Badge>{count}</Badge>
          </div>
          {onUndo && (
            <div
              role="button"
              tabIndex={canUndo ? 0 : -1}
              onClick={(e) => {
                e.stopPropagation();
                if (canUndo) onUndo();
              }}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && canUndo) {
                  e.preventDefault();
                  e.stopPropagation();
                  onUndo();
                }
              }}
              className={cn(
                "p-1.5 rounded hover:bg-neutral-100 transition-colors",
                canUndo ? "cursor-pointer" : "opacity-50 cursor-not-allowed"
              )}
              title="Undo changes"
              aria-disabled={!canUndo}
            >
              <Undo2 className="w-4 h-4" />
            </div>
          )}
        </div>
      </AccordionTrigger>
      <AccordionContent className="px-6 py-4">{children}</AccordionContent>
    </AccordionItem>
  );
};

/**
 * Shared layout for merge suggestions that shows additions, removals, and preview sections.
 */
const MergeSuggestionsLayout: React.FC<MergeSuggestionsLayoutProps> = ({
  hasAdditions = false,
  hasRemovals = false,
  additions,
  removals,
  preview,
  additionsCount = 0,
  removalsCount = 0,
  previewCount = 0,
  additionsLabel = "Additions",
  removalsLabel = "Removals",
  previewLabel = "Preview",
  onUndo,
  canUndoAdditions = true,
  canUndoRemovals = true,
}) => {
  // MARK: state
  const [openSections, setOpenSections] = useState<string[]>([]);

  // MARK: memos
  const hasSuggestions = hasAdditions || hasRemovals;
  const hasPreview = previewCount > 0;

  // MARK: effects
  useEffect(
    function syncOpenSectionsWithAvailableSections() {
      const availableSections = [
        !hasSuggestions && hasPreview && "suggestions",
        hasAdditions && "additions",
        hasRemovals && "removals",
        hasPreview && "preview",
      ].filter(Boolean) as string[];

      // Open all available sections
      setOpenSections(availableSections);
    },
    [hasAdditions, hasRemovals, hasPreview, hasSuggestions]
  );

  if (!hasPreview) {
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
    <div className="h-full overflow-y-auto">
      <Accordion
        type="multiple"
        value={openSections}
        onValueChange={setOpenSections}
        className="w-full"
      >
        {/* NO suggestions: Show "Suggestions" panel with message */}
        {!hasSuggestions && (
          <SuggestionPanel value="suggestions" label="Suggestions" count={0}>
            <div className="flex items-center gap-2 text-neutral-400">
              <MessagesSquare className="w-5 h-5" />
              <span className="text-sm">
                No suggestions available. Use the chat to ask for changes.
              </span>
            </div>
          </SuggestionPanel>
        )}

        {/* HAS suggestions: Show Additions and Removals panels */}
        {hasAdditions && (
          <SuggestionPanel
            value="additions"
            label={additionsLabel}
            count={additionsCount}
            onUndo={onUndo ? () => onUndo("additions") : undefined}
            canUndo={canUndoAdditions}
          >
            {additions}
          </SuggestionPanel>
        )}

        {hasRemovals && (
          <SuggestionPanel
            value="removals"
            label={removalsLabel}
            count={removalsCount}
            onUndo={onUndo ? () => onUndo("removals") : undefined}
            canUndo={canUndoRemovals}
          >
            {removals}
          </SuggestionPanel>
        )}

        {/* Preview section */}
        {hasPreview && (
          <SuggestionPanel
            value="preview"
            label={previewLabel}
            count={previewCount}
          >
            {preview}
          </SuggestionPanel>
        )}
      </Accordion>
    </div>
  );
};

export default MergeSuggestionsLayout;
