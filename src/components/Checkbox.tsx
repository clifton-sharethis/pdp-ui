import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Checkbox component
 *
 * @param className Optional custom CSS class for styling the checkbox
 * @param label Optional text label displayed next to the checkbox
 * @param checkboxBackgroundColor Optional custom background color when checkbox is checked
 * @param value Optional value associated with the checkbox input
 * @param name Optional name attribute for the checkbox input
 * @param checked Indicates whether the checkbox is currently checked
 * @param disabled Optional flag to disable the checkbox
 * @param onChange Event handler called when the checkbox state changes
 */
type CheckboxProps = {
  className?: string;
  label?: string;
  checkboxBackgroundColor?: string;
  value?: string;
  name?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: React.ChangeEventHandler<HTMLInputElement>;
};

const Checkbox = ({
  className,
  checkboxBackgroundColor,
  label,
  value,
  name,
  checked,
  disabled,
  onChange,
}: CheckboxProps) => {
  return (
    <label className={cn("cursor-pointer", className)}>
      <input
        type="checkbox"
        className="hidden"
        value={value}
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
      <div
        className={cn("flex items-center gap-2", {
          "opacity-50 cursor-not-allowed": disabled,
        })}
      >
        <div
          className={cn(
            "w-5 h-5 border border-gray-400 rounded-sm grid place-items-center text-white",
            { "border-royal bg-royal": checked }
          )}
          style={
            checkboxBackgroundColor && checked
              ? {
                  backgroundColor: checkboxBackgroundColor,
                  border: `1px solid ${checkboxBackgroundColor}`,
                }
              : undefined
          }
        >
          {checked && <Check size={18} />}
        </div>
        <span className="text-p whitespace-nowrap">{label}</span>
      </div>
    </label>
  );
};

export default Checkbox;
