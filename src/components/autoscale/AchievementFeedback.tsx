import { AlertTriangle, CheckCircle2, Lightbulb } from "lucide-react";
import React from "react";

import { cn } from "@/lib/utils";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";

type FeedbackVariant = "warning" | "success";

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
  // MARK: memos
  const styles = variant === "warning" ? WARNING_STYLES : SUCCESS_STYLES;
  const Icon = variant === "warning" ? AlertTriangle : CheckCircle2;

  // MARK: render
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

      <div className="flex items-start gap-2 pl-8">
        <Lightbulb className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <div>
          <h5 className="font-medium text-sm">
            How to expand your audience size:
          </h5>
          <ul className="text-sm mt-1.5 space-y-1 list-disc list-inside">
            <li>
              Add more related topics and keywords in your description above
            </li>
            <li>
              Broaden your targeting criteria to include adjacent interests
            </li>
            <li>Use a larger datasource, ex. Predactiv Data</li>
          </ul>
        </div>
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
