import React from "react";

import { cn } from "@/lib/utils";

import InfoTooltip from "./InfoTooltip";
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
}

export interface EditorCardAction {
  id: string;
  icon?: React.ReactNode;
  label?: string;
  wrapper?: (children: React.ReactNode) => React.ReactNode;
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
}) => {
  if (variant === "outer") {
    return (
      <Container type="outer" className={cn(className)}>
        <Header
          className={headerClassName}
          type={variant}
          icon={icon}
          label={label}
          tooltip={tooltip}
          actions={actions}
        />
        <Content className={contentClassName}>{children}</Content>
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
        />
        <Container type="outer" className="m-2">
          <Content className={cn("p-4 px-3", contentClassName)}>
            {children}
          </Content>
        </Container>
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
  const baseClassName = "rounded-xl text-p flex flex-col gap-0";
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
}

const Header = ({
  className,
  type,
  icon,
  label,
  tooltip,
  actions,
}: HeaderProps) => {
  if (!label && !icon && !tooltip && !actions) return <div className="h-4" />;
  return (
    <div
      className={cn(
        "flex justify-between items-start gap-2",
        {
          "p-4 pb-2": type === "outer",
          "p-3 pb-0": type === "inner",
        },
        className
      )}
    >
      <label>
        <span className="flex items-center gap-1 text-p font-normal">
          {icon && <span className="flex items-center text-royal">{icon}</span>}
          {label && (
            <span
              className={cn({
                "font-medium": type === "outer",
                "text-royal-50  mt-1": type === "inner",
              })}
            >
              {label}
            </span>
          )}
          {tooltip && <InfoTooltip tooltip={tooltip} />}
        </span>
      </label>
      {actions && (
        <div className="flex items-center gap-2">
          {actions.map((action) => {
            const buttonRender = (
              <Button
                variant={type === "outer" ? undefined : "outline"}
                className={cn("gap-1.5", { "pr-3": action.icon })}
                size="sm"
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

export interface ContentProps {
  className?: string;
  children: React.ReactNode;
}

export const Content = ({ className, children }: ContentProps) => {
  return (
    <div className={cn("flex flex-col gap-1 w-full p-4 pt-0", className)}>
      {children}
    </div>
  );
};

export default Card;
