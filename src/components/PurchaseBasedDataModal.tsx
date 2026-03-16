import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Input } from "@/components/Input";
import MenuPanel, { MenuPanelOption } from "@/components/MenuPanel";
import SparklesIcon from "@/components/SparklesIcon";
import Button from "@/components/ui/ShadcnButton";
import afsBrands from "@/lib/dictionaries/afs_brands.json";
import afsCategories from "@/lib/dictionaries/afs_categories.json";
import afsLifestyle from "@/lib/dictionaries/afs_lifestyle.json";
import { API } from "@/lib/services/api";
import { PurchaseBasedData } from "@/models/Audience";

import EnumCheckboxesEditor from "./EnumCheckboxesEditor";
import Modal from "./Modal";

type DictionaryItem = { label: string; value: string };
type TabKey = "brands" | "categories" | "lifestyles";

const TABS = [
  {
    key: "brands" as const,
    label: "Brands",
    data: afsBrands as DictionaryItem[],
  },
  {
    key: "categories" as const,
    label: "Categories",
    data: afsCategories as DictionaryItem[],
  },
  {
    key: "lifestyles" as const,
    label: "Lifestyles",
    data: afsLifestyle as DictionaryItem[],
  },
];

const DICTIONARY_LOOKUP = new Map<string, Map<string, DictionaryItem>>(
  TABS.map((tab) => [
    tab.key,
    new Map(tab.data.map((item) => [item.value, item])),
  ])
);

interface PurchaseBasedDataModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value?: PurchaseBasedData;
  onApply: (value: PurchaseBasedData) => void;
}

const PurchaseBasedDataModal = ({
  open,
  onOpenChange,
  value,
  onApply,
}: PurchaseBasedDataModalProps) => {
  // MARK: resources
  const abortControllerRef = useRef<AbortController | null>(null);
  const searchInputRefs = useRef<Record<TabKey, HTMLInputElement | null>>({
    brands: null,
    categories: null,
    lifestyles: null,
  });

  // MARK: state
  const [activeTab, setActiveTab] = useState<TabKey>("brands");
  const [localSelections, setLocalSelections] = useState<PurchaseBasedData>({
    brands: [],
    categories: [],
    lifestyles: [],
  });
  const [searchResults, setSearchResults] = useState<
    Record<TabKey, DictionaryItem[] | null>
  >({
    brands: null,
    categories: null,
    lifestyles: null,
  });
  const [searchLoading, setSearchLoading] = useState<Record<TabKey, boolean>>({
    brands: false,
    categories: false,
    lifestyles: false,
  });

  // MARK: memos
  const handleSmartSearch = useCallback(async (tabKey: TabKey) => {
    const query = searchInputRefs.current[tabKey]?.value.trim() ?? "";
    if (!query) {
      setSearchResults((prev) => ({ ...prev, [tabKey]: null }));
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setSearchLoading((prev) => ({ ...prev, [tabKey]: true }));
    try {
      const keys = await API.searchPurchaseBasedData(query, tabKey);
      if (!controller.signal.aborted) {
        setSearchResults((prev) => ({
          ...prev,
          [tabKey]: resolveKeys(keys, tabKey),
        }));
      }
    } catch {
      if (!controller.signal.aborted) {
        setSearchResults((prev) => ({ ...prev, [tabKey]: null }));
      }
    } finally {
      if (!controller.signal.aborted) {
        setSearchLoading((prev) => ({ ...prev, [tabKey]: false }));
      }
    }
  }, []);

  const menuOptions: MenuPanelOption[] = useMemo(
    () =>
      TABS.map((tab) => ({
        label: tab.label,
        value: tab.key,
        count: localSelections[tab.key]?.length ?? 0,
        render: () => {
          const smartResults = searchResults[tab.key];
          const isLoading = searchLoading[tab.key];

          const selected = localSelections[tab.key] ?? [];
          const base = smartResults !== null ? smartResults : tab.data;
          const lookup = DICTIONARY_LOOKUP.get(tab.key)!;

          const baseValues = new Set(base.map((item) => item.value));
          const pinned = selected
            .filter((key) => !baseValues.has(key))
            .map((key) => lookup.get(key) ?? { label: key, value: key });

          const filtered = [...pinned, ...base];

          return (
            <div className="flex-1 flex flex-col min-h-0 min-w-0">
              <div className="flex items-center border-b border-neutral-500">
                <Input
                  ref={(el) => {
                    searchInputRefs.current[tab.key] = el;
                  }}
                  className="flex-1 min-w-0 w-0 rounded-none px-4 py-6 border-0 focus:shadow-none focus:border-neutral-500"
                  placeholder={`Search ${tab.label.toLowerCase()}...`}
                  disabled={isLoading}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSmartSearch(tab.key);
                    }
                  }}
                />
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin mr-3" />
                ) : (
                  <Button
                    variant="outline"
                    className="mr-2 shrink-0 gap-2"
                    onClick={() => handleSmartSearch(tab.key)}
                  >
                    <SparklesIcon className="w-5 h-5" />
                    Search
                  </Button>
                )}
              </div>
              <div className="overflow-y-auto custom-scrollbar p-3">
                <EnumCheckboxesEditor
                  key={tab.key}
                  options={filtered}
                  value={localSelections[tab.key] ?? []}
                  onChange={(values) =>
                    setLocalSelections((prev) => ({
                      ...prev,
                      [tab.key]: values,
                    }))
                  }
                  sortOptions
                  deferSortOnChange
                  noOptionsMessage="No items found"
                />
              </div>
            </div>
          );
        },
      })),
    [localSelections, searchResults, searchLoading, handleSmartSearch]
  );

  // MARK: effects
  useEffect(
    function syncLocalSelectionsOnOpen() {
      if (open) {
        setLocalSelections({
          brands: value?.brands ?? [],
          categories: value?.categories ?? [],
          lifestyles: value?.lifestyles ?? [],
        });
        setActiveTab("brands");
        for (const input of Object.values(searchInputRefs.current)) {
          if (input) input.value = "";
        }
        setSearchResults({ brands: null, categories: null, lifestyles: null });
        setSearchLoading({ brands: false, categories: false, lifestyles: false });
      }
    },
    [open, value]
  );

  // MARK: handlers
  const handleApply = () => {
    onApply(localSelections);
    onOpenChange(false);
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  const handleClear = (tabKey: string) => {
    setLocalSelections((prev) => ({
      ...prev,
      [tabKey]: [],
    }));
  };

  // MARK: render
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Purchase Based Data"
      titleAppend={<span className="ml-3 flex items-center gap-1.5 text-xs text-neutral-300 font-normal">Powered by <img src="/affinity-solutions-logo.png" alt="Affinity Solutions" className="h-3" /></span>}
      wrapperClassName="sm:max-w-5xl"
      contentClassName="!p-0"
    >
      <MenuPanel
        className="min-h-[400px]"
        sidebarClassName="sm:!w-48"
        renderAreaClassName="max-h-[400px] overflow-y-auto overflow-x-hidden"
        options={menuOptions}
        value={activeTab}
        filterMenuItems={false}
        onChange={(val) => {
          setActiveTab(val as TabKey);
          for (const input of Object.values(searchInputRefs.current)) {
            if (input) input.value = "";
          }
          setSearchResults({ brands: null, categories: null, lifestyles: null });
        }}
        onClear={handleClear}
        onSubmit={handleApply}
        onCancel={handleCancel}
      />
    </Modal>
  );
};

export default PurchaseBasedDataModal;

// MARK: pure functions

function resolveKeys(keys: string[], tabKey: TabKey): DictionaryItem[] {
  const lookup = DICTIONARY_LOOKUP.get(tabKey)!;
  return keys.map(
    (key) => lookup.get(key) ?? { label: key, value: key }
  );
}
