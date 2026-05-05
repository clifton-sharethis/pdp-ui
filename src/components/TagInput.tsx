import { useState } from "react";
import { X } from "lucide-react";

import { Badge } from "@/components/Badge";
import { cn } from "@/lib/utils";

export type TagInputProps = {
  value: string[];
  onChange?: (tags: string[]) => void;
  placeholder?: string;
  /** Accessible name for the tag group (recommended for screen readers). */
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
};

/**
 * Controlled multi-value text field: add tags with Enter or comma, remove with the chip control.
 */
export function TagInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  disabled = false,
  className,
}: TagInputProps) {
  const [inputValue, setInputValue] = useState("");
  const isDisabled = !!disabled;

  const addTag = (tag: string) => {
    if (isDisabled) return;
    if (!onChange) return;
    const t = tag.trim();
    if (t && !value.includes(t)) {
      onChange([...value, t]);
      setInputValue("");
    }
  };

  const removeTag = (index: number) => {
    if (isDisabled) return;
    if (!onChange) return;
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <div
      role={ariaLabel ? "group" : undefined}
      aria-label={ariaLabel}
      className={cn(
        "flex w-full min-h-[38px] flex-wrap items-start content-start gap-2 rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-100",
        "focus-within:border-royal-200 focus-within:ring-2 focus-within:ring-royal-300",
        isDisabled && "border-[#A4A4B8] opacity-50",
        className
      )}
    >
      {value.map((tag, index) => (
        <Badge
          key={`${tag}-${index}`}
          variant="gray"
          className={cn(
            "flex items-center gap-1",
            isDisabled ? "px-2.5" : "pr-1"
          )}
        >
          {tag}
          {!isDisabled && (
            <button
              type="button"
              onClick={() => removeTag(index)}
              className="hover:opacity-80 p-0.5 rounded-full"
              aria-label={`Remove ${tag}`}
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          )}
        </Badge>
      ))}
      {!isDisabled && (
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={isDisabled}
          aria-disabled={isDisabled}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addTag(inputValue);
            }
          }}
          onBlur={() => addTag(inputValue)}
          placeholder={placeholder}
          className={cn(
            "flex-1 min-w-[120px] border-0 outline-none bg-transparent placeholder:text-neutral-400",
            "resize-none overflow-hidden leading-6 py-0",
            isDisabled
              ? "text-neutral-400 cursor-not-allowed"
              : "text-neutral-100"
          )}
        />
      )}
    </div>
  );
}
