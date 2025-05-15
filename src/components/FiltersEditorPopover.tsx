import isEqual from "lodash.isequal";
import React, { useEffect, useRef, useState } from "react";

import EnumCheckboxesEditor from "@/components/EnumCheckboxesEditor";
import { Input } from "@/components/Input";
import PopoverMenuPanel, {
  PopoverMenuPanelProps,
} from "@/components/PopoverMenuPanel";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";

interface FilterEnumValue {
  value: string;
  label: string;
}

interface FilterSchemaItem {
  key: string;
  label: string;
  options: FilterEnumValue[];
}

interface FiltersEditorPopoverProps
  extends Omit<
    PopoverMenuPanelProps,
    "value" | "onChange" | "options" | "children"
  > {
  schema: FilterSchemaItem[];
  value?: Record<string, string[]>;
  onChange?: (value?: Record<string, string[]>) => void;
}

/**
 * A popover component for editing filters with a dynamic schema.
 *
 * @param {Object} props - The component props
 * @param {FilterSchemaItem[]} props.schema - An array of filter schema items defining available filters
 * @param {Record<string, string[]>} [props.value] - Current selected filter values
 * @param {(value: Record<string, string[]>) => void} [props.onChange] - Callback function when filter values change
 * @returns {React.ReactElement} A PopoverMenuPanel with filter editing capabilities
 */
const FiltersEditorPopover: React.FC<FiltersEditorPopoverProps> = ({
  schema,
  value: initialValue,
  onChange,
  ...popoverProps
}) => {
  const [selectedFilterType, setSelectedFilterType] = useState<string>();
  const [filterTypeSearch, setFilterTypeSearch] = useState<string>("");
  const [filterValueSearch, setFilterValueSearch] = useState<string>("");
  const [value, setValue] = useState(initialValue);

  const confirm = useConfirmDialog();
  const [open, setOpen] = useState(false);
  const pendingConfirmation = useRef(false);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(
    function clearFilterSearchOnClose() {
      if (!open) {
        setFilterTypeSearch("");
        setFilterValueSearch("");
      }
    },
    [open]
  );

  useEffect(
    function clearFilterValueSearchOnTypeChange() {
      setFilterValueSearch("");
    },
    [selectedFilterType]
  );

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
          setSelectedFilterType(undefined);
          setOpen(false);
        },
        onCancel: () => {
          pendingConfirmation.current = false;
        },
      });
    } else {
      setOpen(false);
      setSelectedFilterType(undefined);
    }
  };

  const handleSubmit = () => {
    onChange?.(value);
    setOpen(false);
  };

  const handleClearType = (key: string) => {
    const newValue = { ...value };
    delete newValue[key];
    setValue(newValue);
  };

  return (
    <PopoverMenuPanel
      {...popoverProps}
      open={open}
      onOpenChange={(open) => {
        if (!open) {
          if (pendingConfirmation.current) {
            return;
          }
          handleCancel();
          return;
        } else {
          setOpen(open);
        }
      }}
      searchPlaceholder="Filter type..."
      search={filterTypeSearch}
      onSearchChange={setFilterTypeSearch}
      searchAppendRender={
        <Input
          className="border-r-0 border-t-0 border-b-0 border-neutral-500 focus:border-neutral-500 focus:shadow-none outline-none rounded-none px-4 py-6 w-full -ml-2"
          placeholder="Filter value..."
          value={filterValueSearch}
          onChange={(e) => setFilterValueSearch(e.target.value)}
        />
      }
      value={selectedFilterType}
      submitDisabled={isEqual(value, initialValue)}
      onChange={setSelectedFilterType}
      onClear={handleClearType}
      onSubmit={handleSubmit}
      onCancel={handleCancel}
      options={schema
        .filter((f) =>
          f.key.toLowerCase().includes(popoverProps.search?.toLowerCase() ?? "")
        )
        .map((schemaItem) => ({
          label: schemaItem.label,
          value: schemaItem.key,
          count: value?.[schemaItem.key!]?.length ?? undefined,
          disabled: schemaItem?.options?.length === 0,
          render: ({ value: filterKey }) => {
            const options = schema
              .find((f) => f.key === filterKey)
              ?.options.map((option) => {
                let checkboxLabel;
                let checkboxValue;

                if (typeof option === "string") {
                  checkboxValue = option;
                  checkboxLabel = option;
                } else {
                  checkboxValue = option.value;
                  checkboxLabel = option.label;
                }

                return {
                  label: checkboxLabel,
                  value: checkboxValue,
                };
              });

            const enumValue = value?.[filterKey!];
            const enumOptions = options?.filter((option) =>
              option.label
                .toLowerCase()
                .includes(filterValueSearch?.toLowerCase() ?? "")
            );

            return (
              <EnumCheckboxesEditor
                value={enumValue}
                options={enumOptions}
                onChange={(newEnumValue) => {
                  const newValue = { ...value };
                  if (newEnumValue?.length) {
                    newValue[filterKey!] = newEnumValue;
                  } else {
                    delete newValue[filterKey!];
                  }
                  setValue(newValue);
                }}
              />
            );
          },
        }))}
    />
  );
};

export default FiltersEditorPopover;
