import { ChevronDown } from "lucide-react";
import React, { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

import Button from "./Button";
import Select from "./Select";

export interface SelectSwitchProps {
  className?: string;
  selectClassName?: string;
  children: ReactNode;
  options?: SelectSwitchOption[];
  value?: SelectSwitchOption;
  disabled?: boolean;
  onChange: (option: SelectSwitchOption) => void;
}

export interface SelectSwitchOption {
  label: string;
  value: string;
}

const SelectSwitch = React.forwardRef<HTMLInputElement, SelectSwitchProps>(
  (
    {
      className,
      selectClassName,
      children,
      options,
      value,
      disabled,
      onChange,
    },
    ref
  ) => {
    const handleSelection = (option: SelectSwitchOption) => {
      onChange?.(option);
    };

    return (
      <div className={twMerge("relative !h-[40px]", className)}>
        <Button
          className="space-x-1 absolute inset-0 pointer-events-none"
          preset="green"
          disabled={disabled}
        >
          <div className="whitespace-nowrap">{children}</div>
          <ChevronDown size={18} />
        </Button>
        <Select
          ref={ref}
          className={twMerge(
            "bg-neutral-white w-full text-sm absolute inset-0 z-10 opacity-0",
            selectClassName
          )}
          cursorPointer
          options={options}
          value={value}
          onChange={handleSelection}
          isDisabled={disabled}
        />
      </div>
    );
  }
);

SelectSwitch.displayName = "SelectSwitch";

export default SelectSwitch;
