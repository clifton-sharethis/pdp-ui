import { Transition } from "@headlessui/react";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

import ActionChangeLog from "@/components/ActionChangeLog";
import { HistoryItem } from "@/models/HistoryItem";
import { Entry } from "@/pages/authenticated/conversation/assistant/Entry";

interface StackedChangeLogsProps {
  entries: HistoryItem[];
}

export default function StackedChangeLogs({ entries }: StackedChangeLogsProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (entries.length === 0) return null;

  // Single entry - render normally without stacking UI
  if (entries.length === 1) {
    return <Entry {...entries[0]} />;
  }

  const hiddenCount = entries.length - 1;
  const lastEntry = entries[entries.length - 1];
  const hiddenEntries = entries.slice(0, -1);
  const showStackEffect = !isExpanded && hiddenCount > 0;

  return (
    <div className="flex flex-col">
      {/* Hidden entries - shown when expanded */}
      <Transition
        show={isExpanded}
        enter="transition-all duration-300 ease-out overflow-hidden"
        enterFrom="max-h-0 opacity-0"
        enterTo="max-h-[2000px] opacity-100"
        leave="transition-all duration-200 ease-in overflow-hidden"
        leaveFrom="max-h-[2000px] opacity-100"
        leaveTo="max-h-0 opacity-0"
      >
        <div className="flex flex-col gap-4 mb-4">
          {hiddenEntries.map((entry) => (
            <ActionChangeLog
              key={`entry-${entry.historyIndex}`}
              entry={entry}
            />
          ))}
        </div>
      </Transition>

      {/* Last entry - always visible with stacked paper effect */}
      <div
        className="cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <ActionChangeLog
          entry={lastEntry}
          badge={
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded(!isExpanded);
              }}
              className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-royal text-white rounded-full px-2 py-0.5 text-xs font-medium hover:bg-royal/90 transition-colors shadow-sm z-10 whitespace-nowrap"
            >
              <span>{isExpanded ? "Show Less" : `+${hiddenCount}`}</span>
              <ChevronDown
                className={`w-3 h-3 transition-transform duration-200 ${
                  isExpanded ? "rotate-180" : ""
                }`}
              />
            </button>
          }
          stackIndicator={
            showStackEffect ? (
              <div className="absolute -bottom-2 left-2 right-2 flex flex-col items-center gap-0.5 pointer-events-none">
                <div className="w-[97%] h-1 bg-[#F5F0E5] border border-neutral-400 rounded-b-lg" />
                <div className="w-[94%] h-1 bg-[#EBE6DB] border border-neutral-400 rounded-b-lg -mt-0.5" />
              </div>
            ) : null
          }
        />
      </div>
    </div>
  );
}
