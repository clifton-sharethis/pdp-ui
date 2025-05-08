import Checkbox from "@/components/Checkbox";

export interface EnumCheckboxesEditorProps {
  value?: string[];
  options?: {
    label: string;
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
  value,
  options,
  onChange,
}: EnumCheckboxesEditorProps) => {
  return (
    <div className="flex flex-col items-start gap-4 pb-8">
      {options?.map((option) => {
        return (
          <Checkbox
            className="select-none"
            label={option.label}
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
  );
};

export default EnumCheckboxesEditor;
