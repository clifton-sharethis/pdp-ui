import { Plus, X } from "lucide-react";
import React from "react";

import { cn } from "@/lib/utils";

interface ActionBadgeProps {
  /** Visual variant - 'applied' shows X icon (gray), 'suggested' shows + icon (yellow) */
  variant?: "applied" | "suggested";
  /** Selection state for batch operations - 'to-add' shows green border, 'to-remove' shows red border */
  selected?: "to-remove" | "to-add";
  /** Disabled state - makes badge non-interactive with muted styling */
  disabled?: boolean;
  /** Read-only state - makes badge non-interactive while maintaining normal styling */
  readOnly?: boolean;
  /** Function to transform the display value of children */
  prettifier?: (value: React.ReactNode) => React.ReactNode;
  /** Optional suffix content displayed after the main text (e.g., audience size, count) */
  suffix?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}

/**
 * An interactive badge component that performs actions when clicked.
 * Supports 'applied' variant (shows X icon, removes when clicked) and
 * 'suggested' variant (shows + icon, applies when clicked).
 *
 * The `selected` prop provides visual feedback for batch operations:
 * - `"to-add"`: Green border indicates item is queued to be applied
 * - `"to-remove"`: Red border indicates item is queued to be removed
 * - `undefined`: Normal state with no special border
 *
 * @example
 * ```tsx
 * // Applied badge (removable)
 * <ActionBadge variant="applied" onClick={() => removeItem(item)}>
 *   JavaScript
 * </ActionBadge>
 *
 * // Suggested badge (addable)
 * <ActionBadge variant="suggested" onClick={() => addItem(item)}>
 *   React
 * </ActionBadge>
 *
 * // Badge with prettifier to transform display value
 * <ActionBadge
 *   variant="applied"
 *   prettifier={(value) => `#${value}`}
 *   onClick={() => removeTag(item)}
 * >
 *   javascript
 * </ActionBadge>
 *
 * // Batch selection workflow
 * <ActionBadge
 *   variant="suggested"
 *   selected="to-add"
 *   onClick={() => toggleSelection(item)}
 * >
 *   TypeScript
 * </ActionBadge>
 *
 * // Item marked for removal
 * <ActionBadge
 *   variant="applied"
 *   selected="to-remove"
 *   onClick={() => toggleRemoval(item)}
 * >
 *   Vue.js
 * </ActionBadge>
 * ```
 */
const ActionBadge: React.FC<ActionBadgeProps> = ({
  variant,
  className,
  children,
  selected,
  disabled,
  readOnly,
  prettifier,
  suffix,
  ...props
}) => {
  const isInteractive = !disabled && !readOnly;

  return (
    <button
      className={cn(
        "px-2 py-0.5 rounded-md flex items-center gap-1 border-2 border-solid border-transparent",
        className,
        {
          "bg-yellow-200 hover:bg-yellow-100/50 text-neutral-800":
            variant === "suggested" && isInteractive,
          "bg-gray-200 hover:bg-gray-300 text-neutral-100":
            variant === "applied" && isInteractive,
          "bg-gray-200 text-gray-600 cursor-not-allowed": disabled,
          "bg-gray-200 text-gray-600 cursor-default": readOnly,
          "border-green-500 text-gray-950":
            selected === "to-add" && isInteractive,
          "border-red-500 text-gray-500":
            selected === "to-remove" && isInteractive,
        }
      )}
      disabled={disabled || readOnly}
      {...props}
      onClick={isInteractive ? props.onClick : undefined}
    >
      <span className="font-medium text-xs text-left leading-5 flex-1">
        {prettifier ? prettifier(children) : children}
      </span>
      <span className="font-medium">{suffix}</span>
      {variant === "applied" && isInteractive && <X size={12} />}
      {variant === "suggested" && isInteractive && <Plus size={14} />}
    </button>
  );
};

export default ActionBadge;
