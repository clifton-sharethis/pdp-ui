import { Check } from "lucide-react";
import { twMerge } from "tailwind-merge";

type CheckboxProps = {
  label?: string;
  className?: string;
  checkboxBackgroundColor?: string;
  value?: string;
  name?: string;
  checked: boolean;
  onChange: React.ChangeEventHandler<HTMLInputElement>;
};

const Checkbox = ({
  className,
  checkboxBackgroundColor,
  label,
  value,
  name,
  checked,
  onChange,
}: CheckboxProps) => {
  return (
    <label className={twMerge("cursor-pointer", className)}>
      <input
        type="checkbox"
        className="hidden"
        value={value}
        name={name}
        checked={checked}
        onChange={onChange}
      />
      <div className="flex items-center gap-2">
        <div
          className={twMerge(
            "w-5 h-5 border border-gray-400 rounded-sm grid place-items-center text-white",
            checked && "border-royal bg-royal"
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
