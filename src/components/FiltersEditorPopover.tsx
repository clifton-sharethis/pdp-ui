import isEqual from "lodash.isequal";
import React, { useEffect, useRef, useState } from "react";

import EnumCheckboxesEditor from "@/components/EnumCheckboxesEditor";
import PopoverMenuPanel, {
  PopoverMenuPanelProps,
} from "@/components/PopoverMenuPanel";
import SearchableContainer from "@/components/SearchableContainer";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import useCurrentOrganizationUntransformed from "@/hooks/useCurrentOrganizationUntransformed";
import { AudienceFilters, CustomAttributeFilter } from "@/models/Audience";

interface FilterEnumValue {
  value: string;
  label: string;
}

interface FilterSchemaItem {
  key: string;
  label: string;
  options: FilterEnumValue[];
  disabled?: boolean;
  sortOptions?: boolean;
}

interface FiltersEditorPopoverProps
  extends Omit<
    PopoverMenuPanelProps,
    "value" | "onChange" | "options" | "children"
  > {
  schema: FilterSchemaItem[];
  value?: AudienceFilters;
  onChange?: (value?: AudienceFilters) => void;
}

/**
 * A popover component for editing filters with a dynamic schema.
 *
 * @param {Object} props - The component props
 * @param {FilterSchemaItem[]} props.schema - An array of filter schema items defining available filters
 * @param {Record<string, string[]>} [props.value] - Current selected filter values in a map structure {filterKey: [selectedValues]}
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

  const { data: { organization: currentOrganization } = {} } =
    useCurrentOrganizationUntransformed();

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
      className="h-full sm:h-96"
      renderAreaClassName="p-0 sm:w-80"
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
          disabled: schemaItem.disabled || schemaItem?.options?.length === 0,
          render: ({ value: filterKey }) => {
            const schemaItem = schema.find((f) => f.key === filterKey);
            const filterOptions = schemaItem?.options;
            const sortOptions = schemaItem?.sortOptions;

            const rawFilterValue = value?.[filterKey!];

            let filterValue: string[] | undefined;
            if (
              filterKey === "custom_attributes" &&
              Array.isArray(rawFilterValue) &&
              rawFilterValue.length > 0 &&
              typeof rawFilterValue[0] === "object"
            ) {
              filterValue = (
                rawFilterValue as unknown as CustomAttributeFilter[]
              ).map((attr) => attr.key);
            } else {
              filterValue = rawFilterValue as string[] | undefined;
            }

            return (
              <SearchableContainer
                contentClassName="p-3 overflow-auto"
                inputClassName="py-8 sm:py-6"
                search={filterValueSearch}
                onSearchChange={setFilterValueSearch}
                renderContent={(search) => {
                  const filteredOptions = filterOptions?.filter((option) =>
                    option.label
                      .toLowerCase()
                      .includes(search.toLowerCase() ?? "")
                  );
                  return (
                    <EnumCheckboxesEditor
                      value={filterValue}
                      options={filteredOptions}
                      sortOptions={sortOptions}
                      onChange={(newEnumValue) => {
                        const newValue = { ...value };

                        if (newEnumValue?.length) {
                          let toSetValue:
                            | string[]
                            | CustomAttributeFilter[]
                            | undefined;

                          if (
                            filterKey === "custom_attributes" &&
                            currentOrganization?.custom_attributes
                          ) {
                            const customAttributeValues = Object.values(
                              currentOrganization.custom_attributes
                            );
                            toSetValue = newEnumValue
                              .map((key) => {
                                const attr = customAttributeValues.find(
                                  (ca) => ca.key === key
                                );
                                if (!attr) {
                                  return null;
                                }
                                return {
                                  org_id: attr.org_id,
                                  dataset_id: attr.dataset_id,
                                  name: attr.name,
                                  key: attr.key,
                                  expected_size: attr.expected_size,
                                  org_name: attr.org_name,
                                  seed_id: attr.seed_id,
                                };
                              })
                              .filter(
                                (attr): attr is CustomAttributeFilter =>
                                  attr !== null
                              );
                          } else {
                            toSetValue = newEnumValue;
                          }

                          newValue[filterKey!] = toSetValue as string[];
                        } else {
                          delete newValue[filterKey!];
                        }
                        setValue(newValue);
                      }}
                    />
                  );
                }}
              />
            );
          },
        }))}
    />
  );
};

export default FiltersEditorPopover;
