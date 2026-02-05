import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";

type FeedbackVariant = "warning" | "success" | "info";

interface AchievementFeedbackProps {
  variant: FeedbackVariant;
  preferredSize: number;
  className?: string;
}

const AchievementFeedback: React.FC<AchievementFeedbackProps> = ({
  variant,
  preferredSize,
  className,
}) => {
  // MARK: resources
  const containerRef = useRef<HTMLDivElement>(null);

  // MARK: state
  const [showTips, setShowTips] = useState(false);

  // MARK: memos
  const styles =
    variant === "warning"
      ? WARNING_STYLES
      : variant === "info"
        ? INFO_STYLES
        : SUCCESS_STYLES;
  const Icon =
    variant === "warning" ? AlertTriangle : variant === "info" ? Info : CheckCircle2;

  // MARK: effects
  useEffect(
    function scrollToBottomWhenTipsExpand() {
      if (showTips && containerRef.current) {
        // Find the scrollable parent (modal content)
        let parent = containerRef.current.parentElement;
        while (parent) {
          const { overflowY } = getComputedStyle(parent);
          if (overflowY === "auto" || overflowY === "scroll") {
            parent.scrollTo({
              top: parent.scrollHeight,
              behavior: "smooth",
            });
            break;
          }
          parent = parent.parentElement;
        }
      }
    },
    [showTips]
  );

  // MARK: render
  if (variant === "info") {
    return (
      <div
        className={cn("rounded-lg border p-4", styles.container, className)}
      >
        <div className="flex items-start gap-3">
          <Icon className={cn("w-5 h-5 flex-shrink-0 mt-0.5", styles.icon)} />
          <div>
            <h4 className={cn("font-semibold", styles.title)}>
              No Topics Selected
            </h4>
            <p className="text-sm mt-1">
              Select one or more topics above to see how they impact your
              audience size.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "success") {
    return (
      <div
        className={cn("rounded-lg border p-4", styles.container, className)}
      >
        <div className="flex items-start gap-3">
          <Icon className={cn("w-5 h-5 flex-shrink-0 mt-0.5", styles.icon)} />
          <div>
            <h4 className={cn("font-semibold", styles.title)}>Great News!</h4>
            <p className="text-sm mt-1">
              Your autoscaled audience is on track to meet your preferred size.
              The selected topics provide strong coverage for your target
              audience.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        "rounded-lg border p-4 space-y-3",
        styles.container,
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Icon className={cn("w-5 h-5 flex-shrink-0 mt-0.5", styles.icon)} />
        <div>
          <h4 className={cn("font-semibold", styles.title)}>
            Why is my final size lower than expected?
          </h4>
          <p className="text-sm mt-1">
            Our data shows that there isn&apos;t sufficient signals available in
            our system for the topics you&apos;ve selected to reach your
            preferred size of {formatHumanReadableNumber(preferredSize)}. This is common
            when targeting very specific or niche audiences.
          </p>
        </div>
      </div>

      <div className="pl-8">
        <button
          type="button"
          className="flex items-center gap-1 text-sm text-royal hover:underline"
          onClick={() => setShowTips(!showTips)}
        >
          How to expand your audience size
          {showTips ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {showTips && (
          <ul className="text-sm mt-2 space-y-1 list-disc list-inside">
            <li>
              Add more related topics and keywords in your description above
            </li>
            <li>
              Broaden your targeting criteria to include adjacent interests
            </li>
            <li>Use a larger datasource, ex. Predactiv Data</li>
          </ul>
        )}
      </div>
    </div>
  );
};

export default AchievementFeedback;

// MARK: constants
const WARNING_STYLES = {
  container: "bg-[#FFFCF3] border-neutral-400 text-neutral-700",
  icon: "text-red-700",
  title: "text-red-700",
};

const SUCCESS_STYLES = {
  container: "bg-[#FFFCF3] border-neutral-400 text-neutral-700",
  icon: "text-emerald-700",
  title: "text-emerald-700",
};

const INFO_STYLES = {
  container: "bg-[#FFFCF3] border-neutral-400 text-neutral-700",
  icon: "text-red-700",
  title: "text-red-700",
};
