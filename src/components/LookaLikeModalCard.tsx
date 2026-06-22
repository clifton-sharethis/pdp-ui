import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  HelpCircle,
  ListFilterPlus,
  Trash2,
  VectorSquare,
} from "lucide-react";
import React, { useEffect, useMemo } from "react";
import { toast } from "sonner";

import Card, { CardProps } from "@/components/Card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/Collapsible";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useCurrentOrganizationUntransformed from "@/hooks/useCurrentOrganizationUntransformed";
import { API } from "@/lib/services/api";
import { LookaLikeModel } from "@/models/Audience";
import { useLookalikeModelModalStore } from "@/stores/use-lookalike-model-modal-store";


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

  const [percentileValues, setPercentileValues] = React.useState<
    Record<string, number>
  >({});

  const [expandedKeys, setExpandedKeys] = React.useState<string[]>([]);

  const openSignal = useLookalikeModelModalStore((s) => s.openSignal);
  const resetOpenSignal = useLookalikeModelModalStore((s) => s.resetOpenSignal);

  useEffect(() => {
    if (!value || value.length === 0) return;
    const newPercentileValues: Record<string, number> = {};
    value.forEach((model) => {
      newPercentileValues[model.key] = model.percentile
        ? 100 - model.percentile
        : 0;
    });
    setPercentileValues(newPercentileValues);
  }, [value]);

  const { data: { organization: currentOrganization } = {} } =
    useCurrentOrganizationUntransformed();

  const { data: v2ModelsData } = useQuery({
    queryKey: ["lookalike-models-v2"],
    queryFn: async () => {
      const res = await API.listLookalikeModelsV2();
      return res.items ?? [];
    },
  });

  const lookaLikeModelsSchema = useMemo(() => {
    if (!conversationQuery.data) return null;

    // Legacy org-level models
    const orgModelOptions = currentOrganization?.models
      ? Object.values(currentOrganization.models).map((attr) => ({
          value: attr.key,
          label: attr.name,
          disabled: false,
        }))
      : [];

    // v2 API models (only "models_scored" are ready to use)
    const v2ModelOptions = (v2ModelsData ?? [])
      .filter((m) => m.status === "models_scored" && m.modelKey)
      .map((m) => ({
        value: m.modelKey!,
        label: m.name,
        disabled: false,
      }));

    const allOptions = [...orgModelOptions, ...v2ModelOptions];
    if (allOptions.length === 0) return null;

    return {
      key: "looka_like_models",
      label: "Look-a-Like Models",
      options: allOptions,
      disabled: false,
      sortOptions: true,
    };
  }, [currentOrganization?.models, v2ModelsData, conversationQuery]);

  const handleClearAll = () => {
    if (!value || value?.length === 0) {
      toast.info("No models to clear");
      return;
    }

    confirm({
      title: "Clear all Models",
      description:
        "Are you sure you want to clear all Models? This action cannot be undone.",
      onConfirm: () => {
        // Preserve Global for countries as a special case
        onChange?.([]);
        toast.success("All Models cleared");
      },
    });
  };

  const hasFilters = value && Object.keys(value).length > 0;

  if (!lookaLikeModelsSchema) return null;

  return (
    <Card
      {...editorCardProps}
      label="Models"
      icon={<VectorSquare size={16} />}
      tooltip="Add look-a-like model to your audience"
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
              trigger={button}
              schema={lookaLikeModelsSchema}
              value={value?.map((v) => v.key) || []}
              openSignal={openSignal}
              onOpenSignalHandled={resetOpenSignal}
              onChange={(newFilterKeys) => {
                const orgModelValues = Object.values(
                  currentOrganization?.models || {}
                );

                // 1. Map keys to full model objects (org models first, then v2 models)
                const toSetValue = newFilterKeys
                  ?.map((key) => {
                    const orgAttr = orgModelValues.find((ca) => ca.key === key);
                    if (orgAttr) {
                      return {
                        org_id: orgAttr.org_id,
                        dataset_id: orgAttr.dataset_id,
                        name: orgAttr.name,
                        key: orgAttr.key,
                        expected_size: orgAttr.expected_size,
                        org_name: orgAttr.org_name,
                        seed_id: orgAttr.seed_id,
                      } as LookaLikeModel;
                    }
                    const v2Model = (v2ModelsData ?? []).find(
                      (m) => m.modelKey === key
                    );
                    if (v2Model) {
                      return {
                        org_id: v2Model.orgId ?? "",
                        dataset_id: v2Model.datasetId ?? "",
                        name: v2Model.name,
                        key: v2Model.modelKey!,
                        expected_size: 0,
                        org_name: v2Model.orgName ?? "",
                        seed_id: v2Model.seedId ?? "",
                      } as LookaLikeModel;
                    }
                    return null;
                  })
                  .filter((attr): attr is LookaLikeModel => attr !== null);

                // 2. Identify the SPECIFIC key being added right now
                const currentKeys = value?.map((v) => v.key) || [];
                const newlyAddedKey = newFilterKeys?.filter(
                  (key) => !currentKeys.includes(key)
                );
                if (newlyAddedKey) {
                  // 3. ONLY add the new key to the expanded state
                  // This keeps previously opened ones open, and opens the new one
                  setExpandedKeys((prev) => [...prev, ...newlyAddedKey]);
                }

                // 4. Update the parent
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
            <Collapsible
              key={model.key}
              open={expandedKeys.includes(model.key)}
              onOpenChange={(isOpen) => {
                setExpandedKeys((prev) =>
                  isOpen
                    ? [...prev, model.key]
                    : prev.filter((k) => k !== model.key)
                );
              }}
              className="group bg-neutral-600 rounded-xl shadow-sm overflow-hidden"
            >
              {/* Row 1: Trigger area (Model Name and Action Icons) */}
              <CollapsibleTrigger className="w-full flex items-center justify-between p-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-royal-100 text-sm tracking-wide">
                    {`${model.name} model`}
                  </span>
                  <HelpCircle className="w-3.5 h-3.5" />
                </div>

                <div className="flex items-center gap-3">
                  {/* Delete Icon Button */}
                  <button
                    type="button"
                    aria-label="Delete model"
                    className="hover:text-red-400 transition-colors p-1"
                    onClick={(e) => {
                      // Prevents the collapsible from toggling when clicking delete
                      e.stopPropagation();
                      const toSetValue = value.filter(
                        (v) => v.key !== model.key
                      );
                      setExpandedKeys((prev) =>
                        prev.filter((k) => k !== model.key)
                      );
                      onChange?.(toSetValue);
                    }}
                  >
                    <Trash2 size={18} />
                  </button>

                  {/* Collapsible Arrow (Now at the end) */}
                  <ChevronDown
                    size={16}
                    className="text-royal transition-transform duration-200 group-data-[state=open]:rotate-180"
                  />
                </div>
              </CollapsibleTrigger>

              {/* Row 2: Content area (Title, Numeric Display, and Slider) */}
              <CollapsibleContent className="p-4 space-y-4 text-neutral-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">Top</span>
                  </div>

                  <div className="flex bg-white items-center gap-1 px-3 py-1 rounded-xl border border-neutral-500">
                    <span className="text-sm font-bold ">
                      {percentileValues[model.key] !== undefined
                        ? percentileValues[model.key]
                        : 0}
                    </span>
                    <span className="text-xs text-neutral-400">%</span>
                  </div>
                </div>

                <p className="text-xs text-neutral-200 leading-relaxed">
                  To capture the most valuable customer segments. Maximum
                  threshold is 50%.
                </p>

                <PercentileSlider
                  value={[percentileValues[model.key] || 0]}
                  onValueChange={([newVal]) => {
                    // Updates UI immediately
                    setPercentileValues((prev) => ({
                      ...prev,
                      [model.key]: newVal,
                    }));
                  }}
                  onValueCommit={([committedVal]) => {
                    // Only triggers on pointer release
                    const toSetValue = value.map((v) => {
                      if (v.key === model.key) {
                        return { ...v, percentile: 100 - committedVal };
                      }
                      return v;
                    });
                    onChange?.(toSetValue);
                  }}
                  labels={THRESHOLD_LABELS}
                  max={50}
                />
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      ) : (
        <p className="text-sm text-gray-500 select-none text-center py-4">
          No Applied Model yet
        </p>
      )}
    </Card>
  );
};

export default LookaLikeModalCard;
