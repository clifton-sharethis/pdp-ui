import CenteredInfoMessage from "@/components/CenteredInforMessage";
import Checkbox from "@/components/Checkbox";
import { cn } from "@/lib/utils";

export interface EnumCheckboxesEditorProps {
  className?: string;
  value?: string[];
  options?: {
    label?: string;
    value: string;
    disabled?: boolean;
  }[];
  onChange?: (value: string[]) => void;
  noOptionsMessage?: string;
}

/**
 * Renders a set of checkboxes for selecting multiple values from an enum-like list of options.
 *
 * @param {Object} props - The component props
 * @param {string[]} [props.value] - Currently selected values
 * @param {Array<{label: string, value: string}>} [props.options] - List of available checkbox options
 * @param {(value: string[]) => void} [props.onChange] - Callback function triggered when selections change
 * @param {string} [props.noOptionsMessage="No options available"] - Message to display when no options are available
 * @returns {React.ReactElement} A div containing a list of checkboxes or a message indicating no options are available
 */
const EnumCheckboxesEditor = ({
  className,
  value,
  options,
  onChange,
  noOptionsMessage = "No options available",
}: EnumCheckboxesEditorProps) => {
  return options?.length ? (
    <div className={cn("flex flex-col items-start gap-4 pb-8", className)}>
      {options.map((option) => (
        <Checkbox
          key={option.value}
          className="select-none"
          label={option?.label ?? option?.value}
          checked={value?.includes(option.value) ?? false}
          disabled={option?.disabled ?? false}
          onChange={(e) =>
            onChange?.(
              e.target.checked
                ? [...(value ?? []), option.value]
                : (value ?? []).filter((v) => v !== option.value)
            )
          }
          value={option.value}
        />
      ))}
    </div>
  ) : (
    <CenteredInfoMessage>{noOptionsMessage}</CenteredInfoMessage>
  );
};

export default EnumCheckboxesEditor;
