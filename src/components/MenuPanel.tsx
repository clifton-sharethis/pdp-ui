import { Info, X } from "lucide-react";
import React from "react";

import CenteredInfoMessage from "@/components/CenteredInforMessage";
import IconButton from "@/components/IconButton";
import SearchableContainer from "@/components/SearchableContainer";
import Button from "@/components/ui/ShadcnButton";
import { cn } from "@/lib/utils";

export interface MenuPanelOption {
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

export interface MenuPanelProps {
  className?: string;
  sidebarClassName?: string;
  renderAreaClassName?: string;
  options: MenuPanelOption[];
  value?: string;
  search?: string;
  searchPlaceholder?: string;
  submitDisabled?: boolean;
  searchAppendRender?: React.ReactNode;
  emptyMessage?: string;
  filterMenuItems?: boolean;
  onSearchChange?: (search: string) => void;
  onChange?: (value: string) => void;
  onClear?: (value: string) => void;
  onSubmit?: () => void;
  onCancel?: () => void;
}

const MenuPanel: React.FC<MenuPanelProps> = ({
  className,
  sidebarClassName,
  renderAreaClassName,
  options,
  value,
  search,
  searchPlaceholder = "Search...",
  submitDisabled,
  emptyMessage = "No options found",
  filterMenuItems = true,
  onSearchChange,
  onChange,
  onClear,
  onSubmit,
  onCancel,
}) => {
  const selectedOption = options.find((option) => option.value === value);

  return (
    <div className={cn("flex flex-col gap-0 h-full ", className)}>
      <div className={"flex sm:flex-row flex-col gap-0 flex-1 min-h-0"}>
        {filterMenuItems ? (
          <SearchableContainer
            className={cn(
              "flex flex-col gap-0 sm:border-r border-b sm:border-b-0 border-neutral-500",
              "w-full sm:w-72 h-auto sm:h-full flex-1 sm:flex-0 min-h-0"
            )}
            contentClassName="overflow-auto"
            inputClassName="py-8 sm:py-6"
            search={search}
            onSearchChange={onSearchChange}
            searchPlaceholder={searchPlaceholder}
            renderContent={(search) => {
              const filteredOptions = options.filter((option) =>
                option.label.toLowerCase().includes(search?.toLowerCase() ?? "")
              );

              return (
                <div className="flex-1 overflow-auto px-1 py-2 space-y-1">
                  {filteredOptions.length ? (
                    filteredOptions.map((option, index) => (
                      <PopoverMenuItem
                        key={index}
                        label={option.label}
                        selected={option.value === value}
                        count={option.count}
                        disabled={option.disabled}
                        onSelect={() => onChange?.(option.value || "")}
                        onClear={() => onClear?.(option.value || "")}
                      />
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 text-gray-500 h-full ">
                      <Info size={30} />
                      No options found
                    </div>
                  )}
                </div>
              );
            }}
          />
        ) : (
          <div
            className={cn(
              "flex flex-col gap-0 sm:border-r border-b sm:border-b-0 border-neutral-500",
              "w-full sm:w-72 min-h-0 flex-shrink-0",
              "overflow-auto px-1 py-2 space-y-1",
              sidebarClassName
            )}
          >
            {options.map((option, index) => (
              <PopoverMenuItem
                key={index}
                label={option.label}
                selected={option.value === value}
                count={option.count}
                disabled={option.disabled}
                onSelect={() => onChange?.(option.value || "")}
                onClear={() => onClear?.(option.value || "")}
              />
            ))}
          </div>
        )}
        <div
          className={cn(
            "flex overflow-hidden",
            "w-full sm:w-72 sm:h-full flex-1 min-h-0",
            renderAreaClassName
          )}
        >
          {selectedOption ? (
            selectedOption.render({
              label: selectedOption.label,
              value: selectedOption.value,
            })
          ) : (
            <CenteredInfoMessage>{emptyMessage}</CenteredInfoMessage>
          )}
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 bg-white border-t border-neutral-500 p-2">
        <Button
          variant="outline"
          className="border-none"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onCancel?.();
          }}
        >
          Cancel
        </Button>
        <Button onClick={() => onSubmit?.()} disabled={submitDisabled}>
          Apply
        </Button>
      </div>
    </div>
  );
};

interface PopoverMenuItemProps {
  label: string;
  selected?: boolean;
  count?: number;
  disabled?: boolean;
  onSelect?: () => void;
  onClear?: () => void;
}

export const PopoverMenuItem = ({
  label,
  selected,
  count = 0,
  disabled,
  onSelect,
  onClear,
}: PopoverMenuItemProps) => {
  return (
    <div
      className={cn(
        "select-none cursor-pointer flex items-center gap-2 px-4 py-2 pr-2 h-10 text-left justify-between whitespace-nowrap outline-none data-[state=closed]:justify-center hover:bg-neutral-500 hover:text-neutral-100 ring-royal-100 focus-visible:ring-2 ml-0.5 w-[calc(100%-0.25rem)] text-sm rounded-md font-normal truncate group",
        { "bg-neutral-500 font-medium text-neutral-100": selected }
      )}
      onClick={onSelect}
    >
      <span className={cn({ "opacity-50": disabled })}>{label}</span>
      {count > 0 && (
        <div className="flex items-center gap-1">
          <IconButton
            className="rounded-full opacity-0 group-hover:opacity-100"
            onClick={onClear}
          >
            <X size={18} />
          </IconButton>{" "}
          <div
            className={cn(
              "rounded-full bg-royal text-white w-6 h-6 text-sm flex items-center justify-center",
              { "opacity-50": disabled }
            )}
          >
            {count}
          </div>
        </div>
      )}
    </div>
  );
};

export default MenuPanel;
