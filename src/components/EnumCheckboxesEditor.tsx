import { useMemo, useRef } from "react";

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
  sortOptions?: boolean;
  deferSortOnChange?: boolean;
}

/**
 * Renders a set of checkboxes for selecting multiple values from an enum-like list of options.
 *
 * @param {Object} props - The component props
 * @param {string[]} [props.value] - Currently selected values
 * @param {Array<{label: string, value: string}>} [props.options] - List of available checkbox options
 * @param {(value: string[]) => void} [props.onChange] - Callback function triggered when selections change
 * @param {string} [props.noOptionsMessage="No options available"] - Message to display when no options are available
 * @param {boolean} [props.sortOptions=true] - Whether to sort options alphabetically (selected first, then unselected)
 * @returns {React.ReactElement} A div containing a list of checkboxes or a message indicating no options are available
 */
const EnumCheckboxesEditor = ({
  className,
  value,
  options,
  onChange,
  noOptionsMessage = "No options available",
  sortOptions = true,
  deferSortOnChange = false,
}: EnumCheckboxesEditorProps) => {
  const sortBasisRef = useRef<Set<string>>(new Set(value ?? []));
  const optionsKey = useMemo(
    () => options?.map((o) => o.value).join("\0") ?? "",
    [options]
  );
  const prevOptionsKeyRef = useRef(optionsKey);

  if (deferSortOnChange) {
    // Update sort basis only when options content changes (tab/filter switch), not on checkbox clicks
    if (prevOptionsKeyRef.current !== optionsKey) {
      prevOptionsKeyRef.current = optionsKey;
      sortBasisRef.current = new Set(value ?? []);
    }
  } else {
    sortBasisRef.current = new Set(value ?? []);
  }

  const sortedOptions = useMemo(() => {
    if (!options) return [];

    const selectedSet = deferSortOnChange
      ? sortBasisRef.current
      : new Set(value ?? []);

    const pinned = options.filter((option) => selectedSet.has(option.value));
    const unpinned = options.filter((option) => !selectedSet.has(option.value));

    if (sortOptions) {
      const sortAlphabetically = (
        a: (typeof options)[0],
        b: (typeof options)[0]
      ) => {
        const labelA = (a.label ?? a.value).toLowerCase();
        const labelB = (b.label ?? b.value).toLowerCase();
        return labelA.localeCompare(labelB);
      };

      return [
        ...pinned.sort(sortAlphabetically),
        ...unpinned.sort(sortAlphabetically),
      ];
    }

    return [...pinned, ...unpinned];
  }, [options, value, sortOptions, deferSortOnChange]);

  return sortedOptions?.length ? (
    <div className={cn("flex flex-col items-start gap-4 pb-8", className)}>
      {sortedOptions.map((option) => (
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
