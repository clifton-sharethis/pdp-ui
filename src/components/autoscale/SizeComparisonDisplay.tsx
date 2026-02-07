import { ArrowRight, Loader2 } from "lucide-react";
import React from "react";

import { cn } from "@/lib/utils";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";

interface SizeComparisonDisplayProps {
  currentSize: number;
  finalSize: number;
  preferredSize: number;
  isCalculating?: boolean;
  className?: string;
}

const SizeComparisonDisplay: React.FC<SizeComparisonDisplayProps> = ({
  currentSize,
  finalSize,
  preferredSize,
  isCalculating = false,
  className,
}) => {
  // MARK: render
  return (
    <div
      className={cn("flex items-center justify-center gap-4", className)}
    >
      <SizeBox label="Current Size" value={currentSize} />

      <ArrowRight className="text-neutral-400 w-5 h-5 flex-shrink-0" />

      <SizeBox
        label="Final Size"
        subtitle="(After Autoscaling)"
        value={finalSize}
        loading={isCalculating}
        highlighted
      />

      <ArrowRight className="text-neutral-400 w-5 h-5 flex-shrink-0" />

      <SizeBox label="Preferred Size" value={preferredSize} />
    </div>
  );
};

export default SizeComparisonDisplay;

// MARK: helper components
interface SizeBoxProps {
  label: string;
  value: number;
  loading?: boolean;
  highlighted?: boolean;
  subtitle?: string;
}

const SizeBox: React.FC<SizeBoxProps> = ({
  label,
  value,
  loading = false,
  highlighted = false,
  subtitle,
}) => {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-4 py-3 rounded-lg min-w-[100px]",
        highlighted ? "bg-royal text-white" : "bg-neutral-600 text-neutral-100"
      )}
    >
      <span
        className={cn(
          "text-xs font-medium",
          highlighted ? "text-white/70" : "text-neutral-300"
        )}
      >
        {label}
      </span>
      <span className="h-7 flex items-center">
        {loading ? (
          <Loader2 className="animate-spin w-5 h-5" />
        ) : (
          <span className="text-lg font-semibold">
            {formatHumanReadableNumber(value)}
          </span>
        )}
      </span>
      {subtitle && (
        <span
          className={cn(
            "text-xs",
            highlighted ? "text-white/70" : "text-neutral-400"
          )}
        >
          {subtitle}
        </span>
      )}
    </div>
  );
};
