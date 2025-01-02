import classNames from "classnames";
import { Children, ComponentProps, Fragment } from "react";

import { applySeparator } from "@/lib/arrayUtils";
import { twMerge } from "tailwind-merge";

export interface TopDataInfoPanel extends ComponentProps<"div"> {}

const TopDataInfoPanel: React.FC<TopDataInfoPanel> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={twMerge(
        "bg-neutral-600 rounded-xl pl-4 pr-2 py-4 flex flex-col h-full",
        className
      )}
      {...props}
    >
      <div className="overflow-auto custom-scrollbar-2 flex-1 h-full">
        {children}
      </div>
    </div>
  );
};

export interface TopDataInfoPanelItem {
  label: string;
  value: string;
}

export const TopDataInfoPanelItem: React.FC<TopDataInfoPanelItem> = ({
  label,
  value,
}) => {
  return (
    <div className="first:border-t-0 border-t border-neutral-500 py-1">
      <div className="text-p text-neutral-200 mb-1">{label}</div>
      <div className="text-h5 sb">{value}</div>
    </div>
  );
};

export default TopDataInfoPanel;
