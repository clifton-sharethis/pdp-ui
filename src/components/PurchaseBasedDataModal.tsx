import { useEffect, useMemo, useState } from "react";

import MenuPanel, { MenuPanelOption } from "@/components/MenuPanel";
import afsBrands from "@/lib/dictionaries/afs_brands.json";
import afsCategories from "@/lib/dictionaries/afs_categories.json";
import afsLifestyle from "@/lib/dictionaries/afs_lifestyle.json";
import { PurchaseBasedData } from "@/models/Audience";

import EnumCheckboxesEditor from "./EnumCheckboxesEditor";
import Modal from "./Modal";
import SearchableContainer from "./SearchableContainer";

type DictionaryItem = { label: string; value: string };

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
  // MARK: state
  const [activeTab, setActiveTab] = useState<
    "brands" | "categories" | "lifestyles"
  >("brands");
  const [localSelections, setLocalSelections] = useState<PurchaseBasedData>({
    brands: [],
    categories: [],
    lifestyles: [],
  });

  // MARK: memos
  const menuOptions: MenuPanelOption[] = useMemo(
    () =>
      TABS.map((tab) => ({
        label: tab.label,
        value: tab.key,
        count: localSelections[tab.key]?.length ?? 0,
        render: () => (
          <SearchableContainer
            className="flex-1 flex flex-col min-h-0"
            contentClassName="overflow-y-auto custom-scrollbar p-3"
            searchPlaceholder="Search filters..."
            renderContent={(search) => {
              const lower = search?.toLowerCase() ?? "";
              const filtered = lower
                ? tab.data.filter((item) =>
                    item.label.toLowerCase().includes(lower)
                  )
                : tab.data;

              return (
                <EnumCheckboxesEditor
                  options={filtered}
                  value={localSelections[tab.key] ?? []}
                  onChange={(values) =>
                    setLocalSelections((prev) => ({
                      ...prev,
                      [tab.key]: values,
                    }))
                  }
                  sortOptions
                  noOptionsMessage="No items found"
                />
              );
            }}
          />
        ),
      })),
    [localSelections]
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
      description="Powered by affinity solutions"
      wrapperClassName="sm:max-w-5xl"
      contentClassName="!p-0"
    >
      <MenuPanel
        className="min-h-[400px]"
        sidebarClassName="sm:!w-48"
        renderAreaClassName="max-h-[400px] overflow-y-auto"
        options={menuOptions}
        value={activeTab}
        filterMenuItems={false}
        onChange={(val) =>
          setActiveTab(val as "brands" | "categories" | "lifestyles")
        }
        onClear={handleClear}
        onSubmit={handleApply}
        onCancel={handleCancel}
      />
    </Modal>
  );
};

export default PurchaseBasedDataModal;
