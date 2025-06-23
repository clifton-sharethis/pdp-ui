import React from "react";

import { cn } from "@/lib/utils";

import InfoTooltip from "./InfoTooltip";
import SimpleCollapsible from "./SimpleCollapsible";
import Button from "./ui/ShadcnButton";

export interface CardProps {
  variant?: "inner" | "outer";
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  label?: string;
  icon?: React.ReactNode;
  tooltip?: string;
  actions?: EditorCardAction[];
  children: React.ReactNode;
  collapsible?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  closedText?: string;
}

export interface EditorCardAction {
  id: string;
  icon?: React.ReactNode;
  label?: string;
  wrapper?: (children: React.ReactNode) => React.ReactNode;
  onClick?: (e?: React.MouseEvent) => void;
}

const Card: React.FC<CardProps> = ({
  variant = "outer",
  className,
  headerClassName,
  contentClassName,
  icon,
  label,
  tooltip,
  actions,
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
          <Header
            className={headerClassName}
            type={variant}
            icon={icon}
            label={label}
            tooltip={tooltip}
            actions={actions}
            collapsible={collapsible}
            open={open}
            closedText={closedText}
            onToggle={() => onOpenChange?.(!open)}
          />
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
        <Header
          type={variant}
          icon={icon}
          label={label}
          tooltip={tooltip}
          actions={actions}
          collapsible={collapsible}
          open={open}
          closedText={closedText}
          onToggle={() => onOpenChange?.(!open)}
        />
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

export interface HeaderProps {
  className?: string;
  type: "inner" | "outer";
  label?: string;
  icon?: React.ReactNode;
  tooltip?: string;
  actions?: EditorCardAction[];
  collapsible?: boolean;
  open?: boolean;
  closedText?: string;
  onToggle?: () => void;
}

const Header = ({
  className,
  type,
  icon,
  label,
  tooltip,
  actions,
  collapsible = false,
  open = true,
  closedText,
  onToggle,
}: HeaderProps) => {
  return (
    <div
      className={cn(
        "flex justify-between items-center gap-2",
        {
          "px-4": type === "outer",
          "px-3": type === "inner",
        },
        { "cursor-pointer": collapsible },
        className
      )}
      onClick={collapsible ? onToggle : undefined}
    >
      <label className="flex-1 my-1">
        <span className="flex items-center gap-1 text-p font-normal">
          {icon && <span className="flex items-center text-royal">{icon}</span>}
          {label && (
            <span
              className={cn({
                "font-medium": type === "outer",
                "text-royal-50": type === "inner",
              })}
            >
              {label}
            </span>
          )}
          {tooltip && <InfoTooltip tooltip={tooltip} />}
          {closedText && !open && (
            <p className="ml-2 text-xs text-gray-400">{closedText}</p>
          )}
        </span>
      </label>

      {actions && open && (
        <div className="flex items-center gap-2">
          {actions.map((action) => {
            const buttonRender = (
              <Button
                variant={type === "outer" ? undefined : "outline"}
                className={cn("gap-1.5", { "pr-3": action.icon })}
                size="sm"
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

      {collapsible && (
        <div className="flex items-center ml-2">
          <svg
            className={cn("w-4 h-4 transition-transform", {
              "rotate-180": !open,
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
