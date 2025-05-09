import { PopoverProps } from "@radix-ui/react-popover";
import isEqual from "lodash.isequal";
import React, { useEffect, useRef, useState } from "react";

import EnumCheckboxesEditor from "@/components/EnumCheckboxesEditor";
import { Input } from "@/components/Input";
import { Button } from "@/components/ShadcnButton";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/Popover";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { cn } from "@/lib/utils";

interface EnumValue {
  value: string;
  label?: string;
}

interface EnumSchema {
  key: string;
  label?: string;
  options?: EnumValue[];
}

interface EnumEditorPopoverProps
  extends Omit<PopoverProps, "value" | "onChange" | "options"> {
  schema: EnumSchema;
  value?: string[];
  trigger?: React.ReactNode;
  onChange?: (value?: string[]) => void;
}

/**
 * A popover component for editing enum values with search and selection functionality.
 *
 * @component
 * @param {Object} props - The component props
 * @param {EnumSchema} props.schema - The schema defining the enum options
 * @param {string[]} [props.value] - The currently selected enum values
 * @param {React.ReactNode} [props.trigger] - Custom trigger element for the popover
 * @param {(value?: string[]) => void} [props.onChange] - Callback function when enum values change
 */
const EnumEditorPopover: React.FC<EnumEditorPopoverProps> = ({
  schema,
  value: initialValue,
  trigger,
  onChange,
  ...popoverProps
}) => {
  const [search, setSearch] = useState<string>("");
  const [value, setValue] = useState(initialValue);

  const confirm = useConfirmDialog();
  const [open, setOpen] = useState(false);
  const pendingConfirmation = useRef(false);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  const handleCancel = () => {
    if (!isEqual(value, initialValue)) {
      pendingConfirmation.current = true;
      confirm({
        title: "Unsaved changes",
        description:
          "You have unsaved changes. Are you sure you want to discard them?",
        onConfirm: () => {
          pendingConfirmation.current = false;
          setValue(initialValue);
          setOpen(false);
          setSearch("");
        },
        onCancel: () => {
          pendingConfirmation.current = false;
        },
      });
    } else {
      setOpen(false);
      setSearch("");
    }
  };

  const handleSubmit = () => {
    onChange?.(value);
    setOpen(false);
    setSearch("");
  };

  const handleClear = () => {
    pendingConfirmation.current = true;
    confirm({
      title: "Remove all values?",
      description: "Are you sure you want to remove all values?",
      onConfirm: () => {
        pendingConfirmation.current = false;
        onChange?.([]);
        setOpen(false);
        setSearch("");
      },
      onCancel: () => {
        pendingConfirmation.current = false;
      },
    });
  };

  return (
    <Popover
      {...popoverProps}
      open={open}
      onOpenChange={(open) => {
        if (!open && pendingConfirmation.current) {
          return;
        } else {
          setOpen(open);
        }
      }}
    >
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent>
        <div className={cn("flex flex-col gap-0 h-full")}>
          <Input
            className="border-none rounded-none px-4 py-6"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <EnumCheckboxesEditor
            className="p-4 h-48 w-72 overflow-y-auto border-t border-neutral-500"
            value={value}
            options={schema?.options?.filter((f) =>
              f?.label?.toLowerCase().includes(search?.toLowerCase() ?? "")
            )}
            onChange={setValue}
          />
          <div className="flex items-center justify-end gap-2 bg-white border-t border-neutral-500 p-2">
            <Button
              variant="destructive"
              className="border-none"
              onClick={handleClear}
              disabled={!value?.length}
            >
              Clear
            </Button>
            <div className="flex-1" />
            <Button
              variant="outline"
              className="border-none"
              onClick={handleCancel}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isEqual(value, initialValue)}
            >
              Apply
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default EnumEditorPopover;
