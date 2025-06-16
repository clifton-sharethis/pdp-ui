import { Plus, X } from "lucide-react";
import React from "react";

import { cn } from "@/lib/utils";

import { Input } from "./Input";

export interface AppliedSuggestedPanelProps {
  appliedButtonClassName?: string;
  suggestedButtonClassName?: string;
  sufix?: string;
  applied?: Item[];
  appliedOptions?: Item[];
  suggested?: Item[];
  suggestedOptions?: Item[];
  onAppliedChange: (applied: Item[]) => void;
  onSuggestedChange: (suggested: Item[]) => void;
}

interface Item {
  label?: string;
  value: string;
}

const AppliedSuggestedPanel: React.FC<AppliedSuggestedPanelProps> = ({
  appliedButtonClassName,
  suggestedButtonClassName,
  sufix,
  applied,
  appliedOptions,
  suggested,
  suggestedOptions,
  onAppliedChange,
  onSuggestedChange,
}) => {
  return (
    <div className="flex flex-col gap-2">
      <Section
        variant="applied"
        className={appliedButtonClassName}
        title={`Applied${sufix ? ` ${sufix}` : ""}`}
        values={applied}
        options={appliedOptions}
        onChange={onAppliedChange}
      />
      <hr className="mt-2 mb-1 border-t border-neutral-400" />
      <Section
        variant="suggested"
        className={suggestedButtonClassName}
        title={`Similar Suggested${sufix ? ` ${sufix}` : ""}`}
        values={suggested}
        options={suggestedOptions}
        onChange={onSuggestedChange}
      />
    </div>
  );
};

interface SectionProps {
  className?: string;
  title: string;
  variant: "applied" | "suggested";
  values?: Item[];
  options?: Item[];
  onChange?: (value: Item[]) => void;
}

const Section = ({
  className,
  title,
  variant,
  values,
  options,
  onChange,
}: SectionProps) => {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-p  mb-1">{title}</h3>
      <div className="flex gap-2 flex-wrap">
        {values?.map(({ label, value }) => (
          <Badge
            key={value}
            variant={variant}
            className={className}
            onClick={() => onChange?.(value)}
          >
            {label || value}
          </Badge>
        ))}
        <Input className="border-none h-6 w-fit" />
      </div>
    </div>
  );
};

const Badge = ({
  variant,
  className,
  children,
  ...props
}: {
  variant?: "applied" | "suggested";
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}) => {
  return (
    <button
      className={cn(
        "px-2 py-0.5 rounded-md flex items-center gap-1",
        className,
        {
          "bg-yellow-200 hover:bg-yellow-100/50 text-neutral-100":
            variant === "suggested",
          "bg-gray-200 hover:bg-gray-300 text-neutral-100":
            variant === "applied",
        }
      )}
      {...props}
    >
      <span className="font-medium text-xs text-left leading-5 flex-1">
        {children}
      </span>
      {variant === "applied" && <X size={12} />}
      {variant === "suggested" && <Plus size={14} />}
    </button>
  );
};

export default AppliedSuggestedPanel;
