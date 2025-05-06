import { Info } from "lucide-react";
import React from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/Popover";
import { cn } from "@/lib/utils";

import { Button } from "./ShadcnButton";

export interface PopoverMenuPanelProps {
  className?: string;
  renderAreaClassName?: string;
  trigger: React.ReactNode;
  options: PopoverMenuPanelOption[];
  value?: string;
  onChange?: (value: string) => void;
  onSubmit?: () => void;
  onCancel?: () => void;
}

interface PopoverMenuPanelOption {
  label: string;
  value?: string;
  count?: number;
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
  onSubmit,
  onCancel,
}) => {
  const selectedOption = options.find((option) => option.value === value);

  return (
    <Popover>
      <PopoverTrigger>{trigger}</PopoverTrigger>
      <PopoverContent>
        <div className={cn("flex flex-col gap-2 h-full ", className)}>
          <div className={"flex flex-row gap-2 flex-1 min-h-0"}>
            <div className="w-72 h-full overflow-auto space-y-1">
              {options.map((option, index) => (
                <PopoverMenuItem
                  key={index}
                  label={option.label}
                  selected={option.value === value}
                  count={option.count}
                  onClick={() => onChange?.(option.value || "")}
                />
              ))}
            </div>
            <div
              className={cn(
                "p-2 w-72 h-full overflow-auto space-y-1",
                renderAreaClassName
              )}
            >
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
          <div className="absolute bottom-2 right-2 flex items-center justify-end gap-2 bg-white rounded-full mr-4">
            <Button
              variant="outline"
              className="border-none"
              onClick={onCancel}
            >
              Cancel
            </Button>
            <Button onClick={onSubmit}>Apply</Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

interface PopoverMenuItem {
  label: string;
  selected?: boolean;
  count?: number;
  onClick?: () => void;
}

const PopoverMenuItem = ({
  label,
  selected,
  count,
  onClick,
}: PopoverMenuItem) => {
  return (
    <div
      className={cn(
        "cursor-pointer flex items-center gap-2 px-4 py-2 h-10 text-left justify-between whitespace-nowrap outline-none data-[state=closed]:justify-center hover:bg-neutral-500 hover:text-neutral-100 ring-royal-100 focus-visible:ring-2 ml-0.5 w-[calc(100%-0.25rem)] text-sm rounded-md font-normal truncate",
        { "bg-neutral-500 font-medium text-neutral-100": selected }
      )}
      onClick={onClick}
    >
      {label}
      {count && (
        <div className="rounded-full bg-royal text-white w-6 h-6 text-sm flex items-center justify-center">
          {count}
        </div>
      )}
    </div>
  );
};

export default PopoverMenuPanel;
