import { cn } from "@/lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

/**
 * Semantic intents for pipeline / lifecycle status chips.
 * Use these instead of color names so UIs stay consistent across features.
 *
 * - **idle** — Draft or not started; neutral.
 * - **inProgress** — Work happening in the background or waiting on the system (not “ready for user action”).
 * - **succeeded** — Ready for user action, completed successfully, live, processed, or delivered.
 * - **needsAttention** — Invalid, failed, or otherwise blocked; needs a fix.
 * - **inactive** — Archived, cancelled, or ended without implying an error.
 * - **unknown** — Unmapped status; safe fallback.
 */
export type StatusIntent =
  | "idle"
  | "inProgress"
  | "succeeded"
  | "needsAttention"
  | "inactive"
  | "unknown";

/** Design tokens — keep in sync with design system. */
const INTENT_CLASSNAMES: Record<StatusIntent, string> = {
  idle: "border border-[#D1D5DB] bg-[#F3F4F6] text-[#374151]",
  inProgress: "border border-[#F0CF66] bg-[#FFF7D6] text-[#8A5A00]",
  succeeded: "border border-[#86EFAC] bg-[#DCFCE7] text-[#166534]",
  needsAttention: "border border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B]",
  inactive: "border border-[#9CA3AF] bg-[#E5E7EB] text-[#111827]",
  unknown: "border border-[#CBD5E1] bg-[#F1F5F9] text-[#64748B]",
};

const BASE_CLASSNAME =
  "inline-flex w-max max-w-full shrink-0 items-center rounded-md px-2.5 py-1 text-xs leading-none text-center antialiased";

export type StatusBadgeProps = {
  /** Semantic category that drives colors (see StatusIntent). */
  intent: StatusIntent;
  /** Visible label; usually the raw status string or a formatted title case. */
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLSpanElement>, "children">;

/**
 * Unified status chip styling.
 * Map each product’s status strings to a `StatusIntent` in `statusIntentFrom*()` helpers.
 */
export function StatusBadge({
  intent,
  children,
  className,
  ...rest
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        BASE_CLASSNAME,
        INTENT_CLASSNAMES[intent],
        className,
        // Always same weight as other chips; callers must not lighten via className.
        "font-semibold"
      )}
      {...rest}
    >
      {children}
    </span>
  );
}

export function statusIntentClassName(intent: StatusIntent): string {
  return INTENT_CLASSNAMES[intent];
}
