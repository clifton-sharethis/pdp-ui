import { Plus, X } from "lucide-react";
import React from "react";

import SelectMultiFreeform from "@/components/SelectMultiFreeform";
import { cn } from "@/lib/utils";

export interface AppliedSuggestedPanelProps {
  suggestedButtonClassName?: string;
  sufix?: string;
  applied?: Item[];
  appliedOptions?: Item[];
  suggested?: Item[];
  onAppliedChange: (applied: Item[]) => void;
  onSuggestedAdd: (value: string) => void;
}

interface Item {
  label?: string;
  value: string;
}

const AppliedSuggestedPanel: React.FC<AppliedSuggestedPanelProps> = ({
  suggestedButtonClassName,
  sufix,
  applied,
  appliedOptions,
  suggested,
  onAppliedChange,
  onSuggestedAdd,
}) => {
  const selectFieldContainerAdjust = "-ml-2 !w-[calc(100%_+_1rem)] -mb-2";

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-p  mb-1">
        Applied{sufix && <> {sufix}</>}
        <br />
      </h3>
      {appliedOptions ? (
        <div>test</div>
      ) : (
        <SelectMultiFreeform
          className={selectFieldContainerAdjust}
          name="keywords"
          freeform
          value={applied?.map((item) => item.value)}
          onValueChange={(newValue) => {
            onAppliedChange(newValue.map((value) => ({ value }) as Item));
          }}
        />
      )}
      {suggested?.length ? (
        <>
          <hr className="mt-2 mb-1 border-t border-neutral-400" />
          <h3 className="text-p  mb-1">
            Similar suggested {sufix && <> {sufix}</>}
          </h3>
          <div
            className="flex gap-2 flex-wrap pb-1"
            data-cy="suggested-keywords"
          >
            {suggested.map(({ label, value }) => (
              <Badge
                key={value}
                variant="suggested"
                className={suggestedButtonClassName}
                onClick={() => onSuggestedAdd(value)}
              >
                {label || value}
              </Badge>
            ))}
          </div>
        </>
      ) : null}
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
      className={cn("px-2 py-1 rounded-md flex items-center gap-1", className, {
        "bg-yellow-200 hover:bg-yellow-100/50": variant === "suggested",
        "bg-gray-200 hover:bg-gray-100/50": variant === "applied",
      })}
      {...props}
    >
      <span className="text-small text-left leading-5 flex-1">{children}</span>
      {variant === "applied" && <X size={14} />}
      {variant === "suggested" && <Plus size={14} />}
    </button>
  );
};

export default AppliedSuggestedPanel;
