import isEqual from "lodash.isequal";
import React, { useEffect, useRef, useState } from "react";

import EnumCheckboxesEditor from "@/components/EnumCheckboxesEditor";
import Modal from "@/components/Modal";
import SearchableContainer from "@/components/SearchableContainer";
import SimplePopover, { SimplePopoverProps } from "@/components/SimplePopover";
import Button from "@/components/ui/ShadcnButton";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { cn } from "@/lib/utils";
import { useSidebarStore } from "@/stores/use-sidebar-store";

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
  extends Omit<
    SimplePopoverProps,
    "value" | "onChange" | "options" | "children"
  > {
  className?: string;
  schema: EnumSchema;
  value?: string[];
  onChange?: (value?: string[]) => void;
  skipConfirmation?: boolean;
  openSignal?: number;
  onOpenSignalHandled?: () => void;
}

/**
 * A popover component for editing enum values with search and selection functionality.
 *
 * @component
 * @param {Object} props - The component props
 * @param {string} [props.className] - Optional additional CSS classes to apply to the container
 * @param {EnumSchema} props.schema - The schema defining the enum options
 * @param {string[]} [props.value] - The currently selected enum values
 * @param {(value?: string[]) => void} [props.onChange] - Callback function when enum values change
 */
const EnumEditorPopover: React.FC<EnumEditorPopoverProps> = ({
  className,
  schema,
  value: initialValue,
  onChange,
  skipConfirmation,
  openSignal,
  onOpenSignalHandled,
  ...popoverProps
}) => {
  const pendingConfirmation = useRef(false);

  const { isMobile } = useSidebarStore();
  const confirm = useConfirmDialog();

  const [search, setSearch] = useState<string>("");
  const [value, setValue] = useState(initialValue);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    if (!openSignal) return; // handles 0/undefined
  
    setOpen(true);
  
    // important: ack AFTER we open
    onOpenSignalHandled?.();
  }, [openSignal, onOpenSignalHandled]);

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
    if (skipConfirmation) {
      onChange?.([]);
      setOpen(false);
      setSearch("");
      return;
    }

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

  const handleOpenChange = (open: boolean) => {
    if (!open && pendingConfirmation.current) {
      return;
    } else {
      if (!open) {
        handleCancel();
        return;
      }
      setOpen(open);
    }
  };

  const content = (
    <div className="flex flex-col gap-0 h-full">
      <SearchableContainer
        className="flex-1 min-h-0"
        contentClassName="h-auto sm:h-48 sm:min-h-[12rem] flex-none"
        inputClassName="py-8 sm:py-6"
        search={search}
        onSearchChange={setSearch}
        renderContent={(search) => (
          <EnumCheckboxesEditor
            className="p-4 min-w-72 overflow-y-auto border-t border-neutral-500 h-full w-full"
            value={value}
            options={schema?.options?.filter((f) =>
              f?.label?.toLowerCase().includes(search?.toLowerCase() ?? "")
            )}
            onChange={setValue}
          />
        )}
      />
      <div className="flex items-center justify-end gap-2 bg-white border-t border-neutral-500 p-2 ">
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
        <Button onClick={handleSubmit} disabled={isEqual(value, initialValue)}>
          Apply
        </Button>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Modal
        className={cn("rounded-none p-0", className)}
        contentClassName="p-0"
        {...popoverProps}
        open={open}
        onOpenChange={handleOpenChange}
      >
        {content}
      </Modal>
    );
  }

  return (
    <SimplePopover
      className={className}
      {...popoverProps}
      open={open}
      onOpenChange={handleOpenChange}
    >
      {content}
    </SimplePopover>
  );
};

export default EnumEditorPopover;
