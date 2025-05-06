import { Info } from "lucide-react";
import React from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/Popover";
import { cn } from "@/lib/utils";

export interface PopoverMenuPanelProps {
  className?: string;
  renderAreaClassName?: string;
  trigger: React.ReactNode;
  options: PopoverMenuPanelOption[];
  value?: string;
  onChange?: (value: string) => void;
}

interface PopoverMenuPanelOption {
  label: string;
  value?: string;
  render: ({
    label,
    value,
  }: {
    label: string;
    value?: string;
  }) => React.ReactNode;
}

const PopoverMenuPanel: React.FC<PopoverMenuPanelProps> = ({
  className,
  renderAreaClassName,
  trigger,
  options,
  value,
  onChange,
}) => {
  const selectedOption = options.find((option) => option.value === value);

  return (
    <Popover>
      <PopoverTrigger>{trigger}</PopoverTrigger>
      <PopoverContent>
        <div className={cn("flex flex-row gap-2 h-full", className)}>
          <div className="w-60 h-full overflow-auto space-y-1 pr-2">
            {options.map((option, index) => (
              <PopoverMenuItem
                key={index}
                label={option.label}
                selected={option.value === value}
                onClick={() => onChange?.(option.value || "")}
              />
            ))}
          </div>
          <div className={cn("p-2 w-48", renderAreaClassName)}>
            {selectedOption ? (
              selectedOption.render({
                label: selectedOption.label,
                value: selectedOption.value,
              })
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 text-gray-500 h-full ">
                <Info size={30} />
                Select a filter type
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

interface PopoverMenuItem {
  label: string;
  selected?: boolean;
  onClick?: () => void;
}

const PopoverMenuItem = ({ label, selected, onClick }: PopoverMenuItem) => {
  return (
    <div
      className={cn(
        "flex items-center px-4 py-2 text-left justify-start whitespace-nowrap outline-none data-[state=closed]:justify-center hover:bg-neutral-500 hover:text-neutral-100 ring-royal-100 focus-visible:ring-2 ml-0.5 w-[calc(100%-0.25rem)] text-sm rounded-md font-normal truncate",
        { "bg-neutral-500 font-medium text-neutral-100": selected }
      )}
      onClick={onClick}
    >
      {label}
    </div>
  );
};

export default PopoverMenuPanel;
