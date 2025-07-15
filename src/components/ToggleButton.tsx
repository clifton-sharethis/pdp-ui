import React from "react";

import { cn } from "@/lib/utils";

import Button, { ButtonProps } from "./ui/ShadcnButton";

/**
 * A toggle button component that maintains a checked/unchecked state.
 *
 * @example
 * ```tsx
 * const [isSelected, setIsSelected] = useState(false);
 *
 * <ToggleButton
 *   checked={isSelected}
 *   onCheckedChange={setIsSelected}
 * >
 *   Toggle me
 * </ToggleButton>
 * ```
 */
interface ToggleButtonProps
  extends Omit<ButtonProps, "onClick" | "onChange" | "variant"> {
  /** Whether the button is in checked/active state */
  checked: boolean;
  /** Callback fired when the checked state changes */
  onCheckedChange: (checked: boolean) => void;
}

const ToggleButton: React.FC<ToggleButtonProps> = ({
  checked,
  onCheckedChange,
  className,
  ...props
}) => {
  return (
    <Button
      variant={checked ? "default" : "outline"}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "transition-colors border-none select-none rounded-lg",
        checked && "border-transparent",
        !checked &&
          "bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200",
        className
      )}
      {...props}
    />
  );
};

export default ToggleButton;
