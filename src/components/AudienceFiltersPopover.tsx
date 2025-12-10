import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import PopoverMenuPanel from "@/components/PopoverMenuPanel";
import EnumCheckboxesEditor from "@/components/EnumCheckboxesEditor";
import { API } from "@/lib/services/api";
import SearchableContainer from "@/components/SearchableContainer";
import { RadioGroup, RadioGroupItem } from "@/components/RadioGroup";
import { useTaxonomiesQuery } from "@/queries/taxonomy";
import { Taxonomy } from "@/models/Taxonomy";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";

export type Option = { label: string; value: string };

export type AudienceListFilters = {
  taxonomyIds?: string[];
  createdBy?: string[];
  statuses?: string[];
  destinations?: string[];
  tags?: string[];
  customFields?: Record<string, string>;
};

function mapStringsToOptions(values: string[] = []): Option[] {
  return values.map((v) => ({ label: v, value: v }));
}

function mapTaxonomiesToOptions(values: Taxonomy[] = []): Option[] {
  return values.map((t) => ({ label: t.name, value: t._id }));
}

function useCreatedByOptions() {
  return useQuery<Option[]>({
    queryKey: ["audiences", "filters", "createdByOptions"],
    queryFn: async () =>
      mapStringsToOptions(await API.getAudienceCreatedByOptions()),
  });
}

function useTaxonomyOptions() {
  const publicTaxonomiesQuery = useQuery({
    queryKey: ["taxonomies", "public"],
    queryFn: () => API.getPublicTaxonomies(),
  });
  const { query: orgTaxonomiesQuery } = useTaxonomiesQuery();

  const combined = useMemo(() => {
    const publicItems = publicTaxonomiesQuery.data ?? [];
    const orgItems = orgTaxonomiesQuery.data?.items ?? [];
    return mapTaxonomiesToOptions([...publicItems, ...orgItems]);
  }, [publicTaxonomiesQuery.data, orgTaxonomiesQuery.data?.items]);

  const isLoading =
    publicTaxonomiesQuery.isLoading || orgTaxonomiesQuery.isLoading;
  const isError = publicTaxonomiesQuery.isError || orgTaxonomiesQuery.isError;

  return { options: combined, isLoading, isError };
}

function useTagOptions() {
  return useQuery<Option[]>({
    queryKey: ["audiences", "filters", "tagOptions"],
    queryFn: async () => {
      try {
        const data = await API.getAudienceTagOptions();
        const unique = [...new Set(data.flatMap((t) => t))];
        const cleaned = unique.filter((t) => typeof t === "string") as string[];
        return mapStringsToOptions(cleaned);
      } catch {
        return [];
      }
    },
  });
}

type AudienceFiltersPopoverProps = {
  trigger: React.ReactNode;
  value?: AudienceListFilters;
  onChange?: (value?: AudienceListFilters) => void;
  statusOptions?: Option[];
};

const AudienceFiltersPopover = ({
  trigger,
  value: initialValue,
  onChange,
  statusOptions = [],
}: AudienceFiltersPopoverProps) => {
  const [value, setValue] = useState<AudienceListFilters>(initialValue ?? {});
  const [selectedKey, setSelectedKey] = useState<string>("custom_fields");
  const [search, setSearch] = useState<string>("");
  const [open, setOpen] = useState(false);
  const pendingCancel = useRef(false);

  useEffect(() => {
    setValue(initialValue ?? {});
  }, [initialValue]);

  const taxonomyOptions = useTaxonomyOptions();
  const createdByOptions = useCreatedByOptions();
  const tagOptions = useTagOptions();
  const { data: organizationData } = useCurrentOrganization();
  const customFieldOptions =
    organizationData?.organization?.audienceDeliveryFields?.map(
      (field: { label: string }) => ({
        label: field.label,
        value: field.label.toLowerCase().replace(/\s+/g, "_"),
      })
    ) ?? [];

  const schema = [
    {
      key: "custom_fields",
      label: "Custom Fields",
      options: customFieldOptions,
      loading: false,
      multi: false,
    },
    {
      key: "createdBy",
      label: "Created By",
      options: createdByOptions.data ?? [],
      loading: createdByOptions.isLoading,
      multi: false,
    },
    {
      key: "statuses",
      label: "Status",
      options: statusOptions,
      loading: false,
      multi: false,
    },
    {
      key: "tags",
      label: "Tags",
      options: tagOptions.data ?? [],
      loading: tagOptions.isLoading,
      multi: true,
    },
    {
      key: "taxonomyIds",
      label: "Taxonomy",
      options: taxonomyOptions.options,
      loading: taxonomyOptions.isLoading,
      multi: false,
    },
  ];

  const options = schema.map((s) => ({
    label: s.label,
    value: s.key,
    count:
      s.key === "custom_fields"
        ? Object.values(value?.customFields ?? {}).filter(Boolean).length
        : ((value as any)?.[s.key]?.length ?? 0),
    disabled: s.loading || (s.options?.length ?? 0) === 0,
    // Render right side of the popover based on the key
    render: ({ value: key }: { label: string; value?: string }) => {
      const schemaItem = schema.find((x) => x.key === key);
      const current = (value as any)?.[key!] as string[] | undefined;
      const selected = current?.[0] ?? "";

      if (key === "custom_fields") {
        return (
          <div className="flex flex-col gap-3 pb-8 w-full p-4">
            {(schemaItem?.options ?? []).map((cf) => {
              const fieldKey = cf.value;
              const fieldLabel = cf.label;
              const inputValue = value?.customFields?.[fieldKey] ?? "";
              return (
                <label key={fieldKey} className="text-sm w-full">
                  <div className="mb-1">{fieldLabel}</div>
                  <input
                    className="w-full border rounded-md px-2 py-1 text-sm"
                    value={inputValue}
                    onChange={(e) =>
                      setValue((prev) => {
                        const next = { ...(prev ?? {}) };
                        const map = { ...(next.customFields ?? {}) };
                        const val = e.target.value;
                        if (val) {
                          map[fieldKey] = val;
                        } else {
                          delete map[fieldKey];
                        }
                        (next as any).customFields = map;
                        return next;
                      })
                    }
                    placeholder={`Enter ${fieldLabel}`}
                  />
                </label>
              );
            })}
          </div>
        );
      }
      if (schemaItem?.multi) {
        return (
          <SearchableContainer
            contentClassName="overflow-auto p-4"
            inputClassName="m-0"
            renderContent={(search) => {
              const filteredOptions = (schemaItem?.options ?? []).filter(
                (option) =>
                  (option.label ?? option.value)
                    .toLowerCase()
                    .includes((search ?? "").toLowerCase())
              );
              return (
                <EnumCheckboxesEditor
                  value={current}
                  options={filteredOptions}
                  onChange={(newVal) =>
                    setValue((prev) => {
                      const next = { ...prev };
                      (next as any)[key!] = newVal;
                      return next;
                    })
                  }
                />
              );
            }}
          />
        );
      }
      return (
        <SearchableContainer
          contentClassName="p-4 overflow-auto "
          inputClassName="py-8 sm:py-6"
          renderContent={(search) => {
            const filteredOptions = (schemaItem?.options ?? []).filter(
              (option) =>
                (option.label ?? option.value)
                  .toLowerCase()
                  .includes((search ?? "").toLowerCase())
            );
            return (
              <div className="flex flex-col items-start gap-4 pb-2">
                <RadioGroup
                  value={selected}
                  className="gap-4"
                  onValueChange={(val) =>
                    setValue((prev) => {
                      const next = { ...prev };
                      (next as any)[key!] = val ? [val] : [];
                      return next;
                    })
                  }
                >
                  {filteredOptions.map((opt) => (
                    <label
                      key={opt.value}
                      className="flex items-center gap-2 cursor-pointer select-none text-sm"
                    >
                      <RadioGroupItem
                        value={opt.value}
                        className="h-4 w-4 text-royal border-royal data-[state=checked]:bg-royal data-[state=checked]:border-royal"
                      />
                      <span>{opt.label ?? opt.value}</span>
                    </label>
                  ))}
                </RadioGroup>
              </div>
            );
          }}
        />
      );
    },
  }));

  return (
    <PopoverMenuPanel
      className="h-full sm:h-96"
      renderAreaClassName="overflow-auto m-0 p-0"
      trigger={trigger}
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          if (pendingCancel.current) {
            pendingCancel.current = false;
            return;
          }
        }
        setOpen(next);
      }}
      options={options}
      value={selectedKey}
      search={search}
      onSearchChange={setSearch}
      onChange={setSelectedKey}
      onClear={(key) => {
        setValue((prev) => {
          const clone = { ...prev };
          if (key === "custom_fields") {
            (clone as any).customFields = {};
          } else {
            delete (clone as any)[key];
          }
          return clone;
        });
      }}
      onSubmit={() => {
        onChange?.(value);
        setOpen(false);
      }}
      onCancel={() => {
        pendingCancel.current = true;
        setValue(initialValue ?? {});
        setOpen(false);
      }}
    />
  );
};

export default AudienceFiltersPopover;
