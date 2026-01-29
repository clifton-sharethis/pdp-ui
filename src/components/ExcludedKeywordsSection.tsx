import { ChevronDown } from "lucide-react";
import React, { useState } from "react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/Collapsible";
import { cn } from "@/lib/utils";

import ActionBadge from "./ActionBadge";
import AsyncSize from "./AsyncSize";
import Button from "./ui/ShadcnButton";

export interface ExcludedItem {
  label?: string;
  value: string | number;
}

export interface ExcludedKeywordsSectionProps {
  excluded: ExcludedItem[];
  prettifier?: (value: React.ReactNode) => React.ReactNode;
  keywordSizes?: Record<string, number>;
  loadingSizes?: boolean;
  onClearAll?: () => void;
}

/**
 * Collapsible section to display excluded keywords (those with 0 users).
 * Shows count of excluded keywords and allows expanding to see the full list.
 */
const ExcludedKeywordsSection: React.FC<ExcludedKeywordsSectionProps> = ({
  excluded,
  prettifier,
  keywordSizes,
  loadingSizes,
  onClearAll,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const count = excluded.length;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="flex items-center justify-between">
        <CollapsibleTrigger className="flex items-center gap-2 text-sm text-neutral-300 hover:text-neutral-200 cursor-pointer">
          <ChevronDown
            size={16}
            className={cn(
              "transition-transform duration-200",
              isOpen && "rotate-180"
            )}
          />
          <span>
            {count} keyword{count !== 1 ? "s" : ""} excluded (0 users)
          </span>
        </CollapsibleTrigger>
        {onClearAll && (
          <Button
            variant="link"
            size="sm"
            className="text-neutral-300 hover:text-neutral-200"
            onClick={onClearAll}
          >
            Clear all
          </Button>
        )}
      </div>
      <CollapsibleContent>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {excluded.map((item) => {
            const keywordValue = String(item.value);
            const size = keywordSizes?.[keywordValue];

            return (
              <ActionBadge
                key={item.value}
                variant="suggested"
                disabled
                prettifier={prettifier}
                suffix={<AsyncSize size={size} loading={loadingSizes} />}
              >
                {item.label || item.value}
              </ActionBadge>
            );
          })}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};

export default ExcludedKeywordsSection;
