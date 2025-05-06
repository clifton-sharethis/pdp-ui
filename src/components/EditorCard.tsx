import { ListFilterPlus } from "lucide-react";
import React from "react";

import Card, { CardProps } from "@/components/Card";
import InfoTooltip from "@/components/InfoTooltip";
import { Button } from "@/components/ShadcnButton";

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
      <label className="w-full">
        <div className="flex justify-between items-start gap-4 mb-4">
          <span className="flex items-center gap-1 text-p font-medium ">
            {icon && <span className="flex items-center">{icon}</span>}
            {label}
            {tooltip && <InfoTooltip tooltip={tooltip} />}
          </span>
          {actions && (
            <div className="flex items-center gap-2">
              {actions.map((action) => (
                <Button key={action.id} className="gap-1.5" size="sm">
                  {action.icon}
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>
        {children}
      </label>
    </Card>
  );
};

export default EditorCard;
