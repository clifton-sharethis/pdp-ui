import CenteredInfoMessage from "@/components/CenteredInforMessage";
import Checkbox from "@/components/Checkbox";
import { cn } from "@/lib/utils";

export interface EnumCheckboxesEditorProps {
  className?: string;
  value?: string[];
  options?: {
    label?: string;
    value: string;
  }[];
  onChange?: (value: string[]) => void;
}

/**
 * Renders a set of checkboxes for selecting multiple values from an enum-like list of options.
 *
 * @param {Object} props - The component props
 * @param {string[]} [props.value] - Currently selected values
 * @param {Array<{label: string, value: string}>} [props.options] - List of available checkbox options
 * @param {(value: string[]) => void} [props.onChange] - Callback function triggered when selections change
 * @returns {React.ReactElement} A div containing a list of checkboxes
 */
const EnumCheckboxesEditor = ({
  className,
  value,
  options,
  onChange,
}: EnumCheckboxesEditorProps) => {
  return (
    <div className={cn("w-full h-full", className)}>
      {options?.length ? (
        <div className="flex flex-col items-start gap-4 pb-8">
          {options.map((option) => {
            return (
              <Checkbox
                className="select-none"
                label={option?.label ?? option?.value}
                checked={value?.includes(option.value) ?? false}
                onChange={(e) =>
                  onChange?.(
                    e.target.checked
                      ? [...(value ?? []), option.value]
                      : (value ?? []).filter((v) => v !== option.value)
                  )
                }
              />
            );
          })}
        </div>
      ) : (
        <CenteredInfoMessage>No options found</CenteredInfoMessage>
      )}
    </div>
  );
};

export default EnumCheckboxesEditor;
