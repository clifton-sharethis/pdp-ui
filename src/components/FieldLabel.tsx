import React from "react";

import { cn } from "@/lib/utils";

import InfoTooltip from "./InfoTooltip";

interface FieldLabelProps {
  className?: string;
  label: string;
  tooltip?: string;
  required?: boolean;
}

/**
 * A label component for form fields that combines label text with an optional tooltip.
 *
 * @example
 * ```tsx
 * <FieldLabel
 *   label="Taxonomy Name"
 *   tooltip="Enter a descriptive name for your taxonomy"
 *   required
 * />
 * ```
 */
const FieldLabel: React.FC<FieldLabelProps> = ({
  label,
  tooltip,
  className,
  required = false,
}) => {
  return (
    <span className={cn("flex items-center gap-1 text-small", className)}>
      <span>
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </span>
      {tooltip && <InfoTooltip tooltip={tooltip} size="sm" />}
    </span>
  );
};

export default FieldLabel;
