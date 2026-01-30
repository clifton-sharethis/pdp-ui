import React from "react";

import { cn } from "@/lib/utils";

import SectionHeader, { SectionHeaderAction } from "./SectionHeader";
import SimpleCollapsible from "./SimpleCollapsible";

export interface CardProps {
  variant?: "inner" | "outer";
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  label?: string;
  labelClassName?: string;
  icon?: React.ReactNode;
  iconClassName?: string;
  tooltip?: string;
  actions?: SectionHeaderAction[];
  actionsFloating?: boolean;
  children: React.ReactNode;
  collapsible?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  closedText?: string;
}

const Card: React.FC<CardProps> = ({
  variant = "outer",
  className,
  headerClassName,
  contentClassName,
  icon,
  iconClassName,
  label,
  labelClassName,
  tooltip,
  actions,
  actionsFloating = false,
  children,
  collapsible = false,
  open = true,
  onOpenChange,
  closedText,
}) => {
  const hasHeader = label || icon || tooltip || actions;

  if (variant === "outer") {
    return (
      <Container type="outer" className={cn(className)}>
        {hasHeader && (
          <div
            className={cn(
              "flex justify-between items-center gap-2 px-4",
              { "cursor-pointer": collapsible },
              headerClassName
            )}
            onClick={collapsible ? () => onOpenChange?.(!open) : undefined}
          >
            <SectionHeader
              variant="primary"
              className="w-full"
              label={label}
              labelClassName={labelClassName}
              icon={icon}
              iconClassName={iconClassName}
              tooltip={tooltip}
              statusText={closedText}
              hideStatus={open}
              actions={actions}
              hideActions={!open}
              actionsFloating={actionsFloating}
            />
            {collapsible && (
              <div className="flex items-center ml-2">
                <svg
                  className={cn("w-4 h-4 transition-transform", {
                    "rotate-180": open,
                  })}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            )}
          </div>
        )}
        {collapsible ? (
          <SimpleCollapsible
            icon={icon}
            label={label}
            open={open}
            onOpenChange={onOpenChange}
            renderTrigger={() => null}
          >
            <Content className={cn({ "mt-2": hasHeader }, contentClassName)}>
              {children}
            </Content>
          </SimpleCollapsible>
        ) : (
          <Content className={cn({ "mt-2": hasHeader }, contentClassName)}>
            {children}
          </Content>
        )}
      </Container>
    );
  }

  if (variant === "inner") {
    return (
      <Container type="inner" className={cn(className)}>
        <div
          className={cn("flex justify-between items-center gap-2 px-3", {
            "cursor-pointer": collapsible,
          })}
          onClick={collapsible ? () => onOpenChange?.(!open) : undefined}
        >
          <SectionHeader
            variant="secondary"
            className="w-full"
            label={label}
            labelClassName={labelClassName}
            icon={icon}
            iconClassName={iconClassName}
            tooltip={tooltip}
            statusText={closedText}
            hideStatus={open}
            actions={actions}
            hideActions={!open}
            actionsFloating={actionsFloating}
          />
          {collapsible && (
            <div className="flex items-center ml-2">
              <svg
                className={cn("w-4 h-4 transition-transform", {
                  "rotate-180": open,
                })}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          )}
        </div>
        {collapsible ? (
          <SimpleCollapsible
            icon={icon}
            open={open}
            onOpenChange={onOpenChange}
            renderTrigger={() => null}
          >
            <Container type="outer" className="p-0 mx-2 mt-2">
              <Content className={cn("p-4 px-3", contentClassName)}>
                {children}
              </Content>
            </Container>
          </SimpleCollapsible>
        ) : (
          <Content className={cn("p-4 px-3", contentClassName)}>
            {children}
          </Content>
        )}
      </Container>
    );
  }
};

export interface ContainerProps {
  type: "outer" | "inner";
  className?: string;
  children: React.ReactNode;
}

const Container = ({ type, className, children }: ContainerProps) => {
  const baseClassName = "rounded-xl text-p flex flex-col gap-0 py-3";
  const borderedWhiteClassName = "bg-white border border-gray-300";
  const darkerWrapperClassName = "bg-neutral-600";

  return (
    <div
      className={cn(
        baseClassName,
        { [borderedWhiteClassName]: type === "outer" },
        { [darkerWrapperClassName]: type === "inner" },
        className
      )}
    >
      {children}
    </div>
  );
};

export interface ContentProps {
  className?: string;
  children: React.ReactNode;
}

export const Content = ({ className, children }: ContentProps) => {
  return (
    <div className={cn("flex flex-col gap-1 w-full px-4", className)}>
      {children}
    </div>
  );
};

export default Card;
