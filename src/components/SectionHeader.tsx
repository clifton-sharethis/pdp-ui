import React from "react";

import { cn } from "@/lib/utils";

import InfoTooltip from "./InfoTooltip";
import Button from "./ui/ShadcnButton";

export interface SectionHeaderAction {
  id: string;
  icon?: React.ReactNode;
  label?: string;
  wrapper?: (children: React.ReactNode) => React.ReactNode;
  onClick?: (e?: React.MouseEvent) => void;
  disabled?: boolean;
}

interface SectionHeaderProps {
  label?: string;
  icon?: React.ReactNode;
  tooltip?: string;
  statusText?: string;
  hideStatus?: boolean;
  actions?: SectionHeaderAction[];
  hideActions?: boolean;
  variant?: "primary" | "secondary";
  className?: string;
  labelClassName?: string;
}

/**
 * A flexible header component for sections, cards, and panels.
 * Combines label, icon, tooltip, status text, and action buttons.
 *
 * @example
 * ```tsx
 * <SectionHeader
 *   label="Keywords"
 *   tooltip="Manage your keywords"
 *   statusText="5 applied"
 *   hideStatus={isOpen}
 *   actions={[
 *     { id: "add", label: "Add Keywords", onClick: handleAdd }
 *   ]}
 *   hideActions={!isOpen}
 * />
 * ```
 */
const SectionHeader: React.FC<SectionHeaderProps> = ({
  variant = "primary",
  className,
  labelClassName,
  label,
  icon,
  tooltip,
  statusText,
  hideStatus = false,
  actions,
  hideActions = false,
}) => {
  return (
    <div
      className={cn(
        "flex justify-between items-center gap-2 select-none",
        className
      )}
    >
      <div className="flex-1 my-1">
        <span className="flex items-center gap-1 text-p font-normal">
          {icon && <span className="flex items-center text-royal">{icon}</span>}
          {label && (
            <span
              className={cn(
                {
                  "font-medium": variant === "primary",
                  "text-royal-50": variant === "secondary",
                },
                labelClassName
              )}
            >
              {label}
            </span>
          )}
          {tooltip && <InfoTooltip tooltip={tooltip} />}
          {statusText && !hideStatus && (
            <p className="ml-2 text-xs text-gray-400">{statusText}</p>
          )}
        </span>
      </div>

      {actions && !hideActions && (
        <div className="flex items-center gap-2">
          {actions.map((action) => {
            const buttonRender = (
              <Button
                variant={variant === "primary" ? undefined : "outline"}
                className={cn("gap-1.5", { "pr-3": action.icon })}
                size="sm"
                disabled={action.disabled}
                onClick={(e) => {
                  e?.stopPropagation();
                  action.onClick?.(e);
                }}
              >
                {action.icon}
                {action.label}
              </Button>
            );

            if (action.wrapper) {
              return (
                <React.Fragment key={action.id}>
                  {action.wrapper(buttonRender)}
                </React.Fragment>
              );
            }
            return (
              <React.Fragment key={action.id}>{buttonRender}</React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SectionHeader;
