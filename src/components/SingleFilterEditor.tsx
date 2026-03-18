import { ListFilter } from "lucide-react";
import React from "react";

import EnumEditorPopover from "@/components/EnumEditorPopover";
import Button from "@/components/ui/ShadcnButton";
import { cn } from "@/lib/utils";

interface SingleFilterSchema {
  key: string;
  label?: string;
  options?: {
    label?: string;
    value: string;
  }[];
}

/**
 * Render a button that displays a single filter label and value and allows
 * the user to edit the filter values by a popover menu.
 *
 * @param popoverClassName - Additional CSS classes for the popover container.
 * @param schema - The filter schema defining the available options and label.
 * @param value - An array of selected filter values.
 * @param onChange - Callback function triggered when filter values change.
 * @param emptyText - Text to display when no values are selected.
 * @param skipConfirmation - Skip confirmation dialog when clearing or changing values.
 * @param disabled - Disables the filter editor with visual styling (grayed out, cursor-not-allowed). Takes precedence over readOnly.
 * @param readOnly - Prevents editing but maintains normal visual appearance (no pointer cursor, no disabled styling).
 * @param variant - Visual variant of the filter: "default" for standard styling, "addition" for green border highlighting, "removal" for red border highlighting.
 */
export interface SingleFilterEditorProps {
  popoverClassName?: string;
  popoverAlign?: "start" | "center" | "end";
  schema?: SingleFilterSchema;
  value?: string[];
  onChange?: (newValue?: string[]) => void;
  emptyText?: string;
  skipConfirmation?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  variant?: "default" | "addition" | "removal";
}

const OPTIONS_LIMIT = 10;

const SingleFilterEditor: React.FC<SingleFilterEditorProps> = ({
  popoverClassName,
  popoverAlign,
  schema,
  value,
  onChange,
  emptyText = "Unknown filter",
  skipConfirmation,
  disabled,
  readOnly,
  variant = "default",
}) => {
  const labelOptions =
    schema?.options?.filter((option) => value?.includes(option.value)) || [];

  const button = (
    <Button
      className={cn(
        "rounded-md text-xs flex flex-row flex-wrap items-start justify-start gap-2 p-1.5 pr-2 h-auto whitespace-normal text-left border-2",
        disabled
          ? "bg-gray-200 text-gray-600 cursor-not-allowed hover:bg-gray-200 border-transparent"
          : "bg-[#EFEFF3] text-[#6B6A8D] hover:bg-[#EFEFF3]",
        readOnly && !disabled && "cursor-default",
        variant === "addition" && "border-green-500",
        variant === "removal" && "border-red-500",
        variant === "default" && "border-transparent"
      )}
      disabled={disabled}
    >
      <ListFilter size={16} />
      {labelOptions?.length ? (
        <>
          <span className="font-semibold">{schema?.label}:</span>

          {/* values should follow schema order */}
          {labelOptions
            .filter((_option, index) => index <= OPTIONS_LIMIT)
            .map((option, i) => (
              <span key={i}>
                {option.label}
                {i < labelOptions!.length - 1 ? ", " : ""}
              </span>
            ))}

          {labelOptions.length > OPTIONS_LIMIT && (
            <span className="text-gray-500 font-semibold">
              +{labelOptions.length - OPTIONS_LIMIT} more...
            </span>
          )}
        </>
      ) : (
        <>
          {schema?.label ? (
            <>
              <span className="font-semibold">{schema.label}:</span>
              <span className="font-semibold">{emptyText}</span>
            </>
          ) : (
            <span className="font-semibold">{emptyText}</span>
          )}
        </>
      )}
    </Button>
  );

  if (!schema?.options?.length || readOnly || disabled) {
    return button;
  }

  return (
    <EnumEditorPopover
      className={cn("w-80", popoverClassName)}
      align={popoverAlign}
      trigger={button}
      schema={schema}
      value={value}
      onChange={onChange}
      skipConfirmation={skipConfirmation}
    />
  );
};

export default SingleFilterEditor;
