import React from "react";

import { cn } from "@/lib/utils";

import InfoTooltip from "./InfoTooltip";
import SimpleTooltip from "./SimpleTooltip";
import Button from "./ui/ShadcnButton";

export interface SectionHeaderAction {
  id: string;
  icon?: React.ReactNode;
  label?: string;
  variant?: "default" | "outline" | "ghost" | "link" | "link-royal";
  wrapper?: (children: React.ReactNode) => React.ReactNode;
  onClick?: (e?: React.MouseEvent) => void;
  disabled?: boolean;
  tooltip?: string;
}

interface SectionHeaderProps {
  label?: string;
  icon?: React.ReactNode;
  iconClassName?: string;
  tooltip?: string;
  statusText?: string;
  hideStatus?: boolean;
  actions?: SectionHeaderAction[];
  hideActions?: boolean;
  actionsFloating?: boolean;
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
  iconClassName,
  label,
  icon,
  tooltip,
  statusText,
  hideStatus = false,
  actions,
  hideActions = false,
  actionsFloating = false,
}) => {
  return (
    <div
      className={cn(
        actionsFloating
          ? "relative"
          : "flex justify-between items-center gap-2 select-none",
        className
      )}
    >
      <div className={actionsFloating ? "" : "flex-1 my-1"}>
        <span className="flex items-center gap-1 text-p font-normal">
          {icon && <span className={cn("flex items-center text-royal", iconClassName)}>{icon}</span>}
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
        <div
          className={cn(
            "flex items-center gap-2",
            actionsFloating && "absolute top-0 right-0"
          )}
        >
          {actions.map((action) => {
            const getButtonVariant = () => {
              if (action.variant) {
                return action.variant === "default"
                  ? undefined
                  : action.variant;
              }
              return variant === "primary" ? undefined : "outline";
            };

            const isIconOnly = action.icon && !action.label;

            const buttonRender = (
              <Button
                variant={isIconOnly ? "icon" : getButtonVariant()}
                className={cn(
                  isIconOnly ? "w-8 h-8 p-1.5 text-royal" : "gap-1.5",
                  {
                    "pr-3": action.icon && action.label,
                  }
                )}
                size={isIconOnly ? "icon" : "sm"}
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

            let render = buttonRender;
            if (action.tooltip) {
              render = (
                <SimpleTooltip value={action.tooltip} side="bottom">
                  {buttonRender}
                </SimpleTooltip>
              );
            }

            if (action.wrapper) {
              return (
                <React.Fragment key={action.id}>
                  {action.wrapper(render)}
                </React.Fragment>
              );
            }
            return <React.Fragment key={action.id}>{render}</React.Fragment>;
          })}
        </div>
      )}
    </div>
  );
};

export default SectionHeader;
