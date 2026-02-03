import { Filter, HelpCircle, ListFilterPlus } from "lucide-react";
import { X } from "lucide-react";
import React, { useEffect, useMemo } from "react";
import { toast } from "sonner";

import Card, { CardProps } from "@/components/Card";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useCurrentOrganizationUntransformed from "@/hooks/useCurrentOrganizationUntransformed";
import { LookaLikeModel } from "@/models/Audience";

import EnumEditorPopover from "./EnumEditorPopover";
import { SectionHeaderAction } from "./SectionHeader";
import PercentileSlider from "./ui/PercentileSlider";

interface LookaLikeModalCard extends Omit<CardProps, "children" | "label"> {
  value?: LookaLikeModel[];
  onChange?: (newValue?: LookaLikeModel[]) => void;
}

const THRESHOLD_LABELS = ["1%", "10%", "20%", "30%", "40%", "50% Max"];

/**
 * A component for editing and managing filters displayed in a card.
 *
 * @component
 * @param {Object} props - The component properties
 * @param {Record<string, string[]>} props.value - The current filter configuration
 * @param {(value: Record<string, string[]>) => void} props.onChange - Function to update the filter configuration
 * @param {EditorCardProps} props.editorCardProps - Additional editor card properties
 *
 * @returns {React.ReactElement}
 */
const LookaLikeModalCard: React.FC<LookaLikeModalCard> = ({
  value,
  onChange,
  ...editorCardProps
}) => {
  const conversationQuery = useCurrentConversation();
  const confirm = useConfirmDialog();

  const [percentileValues, setPercentileValues] = React.useState<Record<string, number>>({});


  useEffect(() => {
    if (!value || value.length ===0 ) return;
    const newPercentileValues: Record<string, number> = {};
    value.forEach((model) => {
      newPercentileValues[model.key] = model.percentile || 0;
    });
    setPercentileValues(newPercentileValues);
  }, [value])

  const { data: { organization: currentOrganization } = {} } =
    useCurrentOrganizationUntransformed();

  const lookaLikeModelsSchema = useMemo(() => {
    if (!currentOrganization?.custom_attributes || !conversationQuery.data)
      return null;

    const customAttributeValues = Object.values(
      currentOrganization.custom_attributes
    );
    if (customAttributeValues.length === 0) return null;

    return {
      key: "custom_attributes",
      label: "Custom Attributes",
      options: customAttributeValues.map((attr) => ({
        value: attr.key,
        label: attr.name,
        disabled: false,
      })),
      disabled: false,
      sortOptions: true,
    };
  }, [currentOrganization?.custom_attributes, conversationQuery]);

  const handleClearAll = () => {
    if (!value || value?.length === 0) {
      toast.info("No filters to clear");
      return;
    }

    confirm({
      title: "Clear all models",
      description:
        "Are you sure you want to clear all models? This action cannot be undone.",
      onConfirm: () => {
        // Preserve Global for countries as a special case
        onChange?.([]);
        toast.success("All models cleared");
      },
    });
  };

  const hasFilters = value && Object.keys(value).length > 0;

  if (!lookaLikeModelsSchema) return null;

  return (
    <Card
      {...editorCardProps}
      label="Look-ALike Models"
      icon={<Filter size={16} />}
      tooltip="Add look-alike model your audience"
      actions={[
        ...(hasFilters
          ? ([
              {
                id: "clear-all",
                label: "Clear All",
                onClick: handleClearAll,
                variant: "link-royal",
              },
            ] as SectionHeaderAction[])
          : []),
        {
          id: "add-model",
          label: "Add Models",
          icon: <ListFilterPlus size={16} />,
          wrapper: (button) => (
            <EnumEditorPopover
              //className={cn(popoverClassName, "w-80")}
              trigger={button}
              schema={lookaLikeModelsSchema}
              value={value?.map((v) => v.key) || []}
              onChange={(newFilterValue) => {
                const customAttributeValues = Object.values(
                  currentOrganization?.custom_attributes || {}
                );
                const toSetValue = newFilterValue
                  ?.map((key) => {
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
                    (attr): attr is LookaLikeModel => attr !== null
                  );

                onChange?.(toSetValue);
              }}
              skipConfirmation={true}
            />
          ),
        },
      ]}
    >
      {value && value.length > 0 ? (
        <div className="flex flex-col gap-4">
          {value.map((model) => (
            /* 1. Container for each model's Tag + Slider */
            <div
              key={model.key}
              className="flex flex-col gap-4 p-4 border border-neutral-500 rounded-xl bg-white shadow-sm"
            >
              {/* 2. The Model Tag (Your existing code) */}
              <div className="flex items-center justify-between">
                <span className="inline-flex w-fit items-center gap-2 h-8 px-3 rounded-xl bg-neutral-500 text-royal text-sm">
                  <span className="font-semibold">{model.name}</span>
                  <button
                    type="button"
                    className="text-royal hover:text-royal/80"
                    onClick={() => {
                      // Your existing removal logic
                      const toSetValue = value.filter(
                        (v) => v.key !== model.key
                      );
                      onChange?.(toSetValue);
                    }}
                  >
                    <X size={16} />
                  </button>
                </span>
              </div>

              {/* 3. The Threshold UI Block */}
              <div className="space-y-4 bg-neutral-600 p-4 rounded-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">
                      Percentile Thresholds
                    </span>
                    <HelpCircle className="w-3 h-3 text-neutral-400" />
                  </div>

                  {/* Numeric Display Box - Linked to model value */}
                  <div className="flex bg-white items-center gap-1  px-3 py-1 rounded border border-neutral-500">
                    <span className="text-sm font-bold text-neutral-700">
                      {/* Fallback to 26 if threshold isn't set yet */}
                      {percentileValues[model.key] !== undefined ? percentileValues[model.key] : 0}
                    </span>
                    <span className="text-xs text-neutral-400">%</span>
                  </div>
                </div>
                <p className="text-xs ">
                  To capture the most valuable customer segments. Maximum
                  threshold is 50%.
                </p>
                {/* Slider updates only this specific model in the array */}

                <PercentileSlider
                  value={[percentileValues[model.key] || 0]} // Get the current model's threshold value
                  onValueChange={([newVal]) => {
                    setPercentileValues((prev) => ({
                      ...prev,
                      [model.key]: newVal,
                    }));  
                  }}
                  onValueCommit={([committedVal]) => {
                    const toSetValue = value.map((v) => {
                      if (v.key === model.key) {
                        return {
                          ...v,
                          percentile: committedVal,
                        };
                      }
                      return v;
                    });
                    onChange?.(toSetValue);
                  }}
                  labels={THRESHOLD_LABELS}
                  max={50}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-gray-500 select-none">No Models</p>
      )}
    </Card>
  );
};

export default LookaLikeModalCard;
