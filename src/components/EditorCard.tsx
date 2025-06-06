import React from "react";

import Card, { CardProps } from "@/components/Card";
import InfoTooltip from "@/components/InfoTooltip";
import Button from "@/components/ui/ShadcnButton";
import { cn } from "@/lib/utils";

export interface EditorCardProps extends CardProps {
  children: React.ReactNode;
  label: string;
  icon?: React.ReactNode;
  tooltip?: string;
  actions?: EditorCardAction[];
}

export interface EditorCardAction {
  id: string;
  icon?: React.ReactNode;
  label?: string;
  wrapper?: (children: React.ReactNode) => React.ReactNode;
}

const EditorCard: React.FC<EditorCardProps> = ({
  label,
  children,
  icon,
  tooltip,
  actions,
  ...props
}) => {
  return (
    <Card {...props}>
      <div className="flex flex-col gap-1 w-full">
        <div className="flex justify-between items-start gap-4 mb-2">
          <label>
            <span className="flex items-center gap-1 text-p font-medium ">
              {icon && <span className="flex items-center">{icon}</span>}
              {label}
              {tooltip && <InfoTooltip tooltip={tooltip} />}
            </span>
          </label>
          {actions && (
            <div className="flex items-center gap-2">
              {actions.map((action) => {
                const buttonRender = (
                  <Button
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
                  <React.Fragment key={action.id}>
                    {buttonRender}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>
        {children}
      </div>
    </Card>
  );
};

export default EditorCard;
