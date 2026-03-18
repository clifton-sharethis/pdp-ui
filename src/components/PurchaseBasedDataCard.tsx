import { CreditCard, ListFilterPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import Card, { CardProps } from "@/components/Card";
import SingleFilterEditor from "@/components/SingleFilterEditor";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import afsBrands from "@/lib/dictionaries/afs_brands.json";
import afsCategories from "@/lib/dictionaries/afs_categories.json";
import afsLifestyle from "@/lib/dictionaries/afs_lifestyle.json";
import { PurchaseBasedData } from "@/models/Audience";
import { usePurchaseBasedDataModalStore } from "@/stores/use-purchase-based-data-modal-store";

import PurchaseBasedDataModal from "./PurchaseBasedDataModal";
import { SectionHeaderAction } from "./SectionHeader";

type DictionaryItem = { label: string; value: string };

const dictionaries: Record<string, DictionaryItem[]> = {
  brands: afsBrands as DictionaryItem[],
  categories: afsCategories as DictionaryItem[],
  lifestyles: afsLifestyle as DictionaryItem[],
};

const CATEGORY_LABELS: Record<string, string> = {
  brands: "Brands",
  categories: "Categories",
  lifestyles: "Lifestyles",
};

const POPOVER_WIDTHS: Record<string, string> = {
  brands: "w-[56rem]",
  categories: "w-[36rem]",
  lifestyles: "w-[40rem]",
};

interface PurchaseBasedDataCardProps
  extends Omit<CardProps, "children" | "label"> {
  value?: PurchaseBasedData;
  onChange?: (newValue?: PurchaseBasedData) => void;
}

const PurchaseBasedDataCard = ({
  value,
  onChange,
  ...cardProps
}: PurchaseBasedDataCardProps) => {
  // MARK: stores
  const confirm = useConfirmDialog();
  const openSignal = usePurchaseBasedDataModalStore((s) => s.openSignal);
  const resetOpenSignal = usePurchaseBasedDataModalStore(
    (s) => s.resetOpenSignal
  );

  // MARK: state
  const [modalOpen, setModalOpen] = useState(false);

  // MARK: effects
  useEffect(function openModalOnAISignal() {
    if (openSignal > 0) {
      resetOpenSignal();
      setModalOpen(true);
    }
  }, [openSignal, resetOpenSignal]);

  // MARK: handlers
  const totalSelected =
    (value?.brands?.length ?? 0) +
    (value?.categories?.length ?? 0) +
    (value?.lifestyles?.length ?? 0);

  const handleClearAll = () => {
    if (totalSelected === 0) {
      toast.info("No filters to clear");
      return;
    }

    confirm({
      title: "Clear all Purchase Based Data",
      description:
        "Are you sure you want to clear all Purchase Based Data filters? This action cannot be undone.",
      onConfirm: () => {
        onChange?.({ brands: [], categories: [], lifestyles: [] });
        toast.success("All Purchase Based Data filters cleared");
      },
    });
  };

  const handleApply = (newValue: PurchaseBasedData) => {
    onChange?.(newValue);
  };

  // MARK: render
  const actions: SectionHeaderAction[] = [];

  if (totalSelected > 0) {
    actions.push({
      id: "clear-all",
      label: "Clear All",
      onClick: handleClearAll,
      variant: "link-royal",
    });
  }

  actions.push({
    id: "add-purchase-data",
    label: "Add",
    icon: <ListFilterPlus size={16} />,
    onClick: () => setModalOpen(true),
  });

  return (
    <Card
      {...cardProps}
      label="Purchase Based Data"
      icon={<CreditCard size={16} />}
      tooltip="Add purchase-based audience filters powered by Affinity Solutions"
      actions={actions}
    >
      {totalSelected > 0 ? (
        <div className="flex flex-row gap-2 flex-wrap">
          {(["brands", "categories", "lifestyles"] as const).map((category) => {
            const items = value?.[category];
            if (!items || items.length === 0) return null;
            return (
              <SingleFilterEditor
                key={category}
                popoverClassName={POPOVER_WIDTHS[category]}
                popoverAlign="start"
                schema={{
                  key: category,
                  label: CATEGORY_LABELS[category],
                  options: dictionaries[category],
                }}
                value={items}
                onChange={(newValue) => {
                  onChange?.({
                    ...value,
                    [category]: newValue ?? [],
                  });
                }}
              />
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-gray-500 select-none text-center py-4">
          No Applied Purchase Based Data yet
        </p>
      )}

      <div className="flex items-center justify-end gap-1.5 pt-1 px-1">
        <span className="text-xs text-gray-400">Powered by</span>
        <img src="/affinity-solutions-logo.png" alt="Affinity Solutions" className="h-3" />
      </div>

      <PurchaseBasedDataModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        value={value}
        onApply={handleApply}
      />
    </Card>
  );
};

export default PurchaseBasedDataCard;
