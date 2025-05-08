import { Info } from "lucide-react";
import React from "react";

import { Input } from "@/components/Input";
import { Button } from "@/components/ShadcnButton";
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
  search?: string;
  onSearchChange?: (search: string) => void;
  onChange?: (value: string) => void;
  onSubmit?: () => void;
  onCancel?: () => void;
}

interface PopoverMenuPanelOption {
  label: string;
  value?: string;
  count?: number;
  disabled?: boolean;
  render: ({
    label,
    value,
  }: {
    label: string;
    value?: string;
  }) => React.ReactNode;
}
/**
 * Renders a popover menu panel with search functionality and a list of selectable options.
 *
 * @component
 * @param {Object} props - The component properties
 * @param {string} [props.className] - Additional CSS classes for the popover menu panel
 * @param {string} [props.renderAreaClassName] - CSS classes for the render area
 * @param {React.ReactNode} props.trigger - The element that triggers the popover
 * @param {PopoverMenuPanelOption[]} props.options - List of selectable options
 * @param {string} [props.value] - Currently selected option value
 * @param {string} [props.search] - Current search input value
 * @param {(search: string) => void} [props.onSearchChange] - Callback for search input changes
 * @param {(value: string) => void} [props.onChange] - Callback when an option is selected
 * @param {() => void} [props.onSubmit] - Optional submit handler
 * @param {() => void} [props.onCancel] - Optional cancel handler
 * @returns {React.ReactElement} A popover menu panel component
 */
const PopoverMenuPanel: React.FC<PopoverMenuPanelProps> = ({
  className,
  renderAreaClassName,
  trigger,
  options,
  value,
  search,
  onSearchChange,
  onChange,
  onSubmit,
  onCancel,
}) => {
  const selectedOption = options.find((option) => option.value === value);

  return (
    <Popover>
      <PopoverTrigger>{trigger}</PopoverTrigger>
      <PopoverContent className="rounded-full p-0">
        <div className={cn("flex flex-col gap-0 h-full ", className)}>
          <Input
            className="border-none rounded-none px-4 py-6"
            placeholder="Search..."
            value={search}
            onChange={(e) => onSearchChange?.(e.target.value)}
          />
          <div
            className={
              "flex flex-row gap-2 flex-1 min-h-0 border-t border-neutral-500"
            }
          >
            <div className="w-72 h-full overflow-auto space-y-1 border-r border-neutral-500 px-1 py-2">
              {options.length ? (
                options.map((option, index) => (
                  <PopoverMenuItem
                    key={index}
                    label={option.label}
                    selected={option.value === value}
                    count={option.count}
                    disabled={option.disabled}
                    onClick={() => onChange?.(option.value || "")}
                  />
                ))
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 text-gray-500 h-full ">
                  <Info size={30} />
                  No options found
                </div>
              )}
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
          <div className="flex items-center justify-end gap-2 bg-white border-t border-neutral-500 p-2">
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
  disabled?: boolean;
  onClick?: () => void;
}

const PopoverMenuItem = ({
  label,
  selected,
  count,
  disabled,
  onClick,
}: PopoverMenuItem) => {
  return (
    <div
      className={cn(
        "select-none cursor-pointer flex items-center gap-2 px-4 py-2 h-10 text-left justify-between whitespace-nowrap outline-none data-[state=closed]:justify-center hover:bg-neutral-500 hover:text-neutral-100 ring-royal-100 focus-visible:ring-2 ml-0.5 w-[calc(100%-0.25rem)] text-sm rounded-md font-normal truncate",
        { "bg-neutral-500 font-medium text-neutral-100": selected },
        { "cursor-not-allowed opacity-50": disabled }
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
