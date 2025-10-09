import { useQuery } from "@tanstack/react-query";
import React, { useMemo, useState } from "react";
import { toast } from "sonner";

import AppliedSuggestedPanel from "@/components/AppliedSuggestedPanel";
import Card, { CardProps } from "@/components/Card";
import PredictorAttributesModal from "@/components/MLIntelligentFieldContainer/PredictorAttributesModal";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { useCurrentConversationMutation } from "@/hooks/useCurrentConversationMutation";
import { useIsCurrentAudiencePublicTaxonomy } from "@/hooks/useIsCurrentAudiencePublicTaxonomy";
import { transformPredictorAttribute } from "@/lib/predictors";
import { API } from "@/lib/services/api";

const IntelligentMLSignalsCard: React.FC<
  Omit<CardProps, "children" | "closedText">
> = ({ onOpenChange, ...props }) => {
  const wrappedOnOpenChange = (open: boolean) => {
    onOpenChange?.(open);
  };
  const { data: conversation } = useCurrentConversation();
  const conversationId = conversation?._id;

  const { mutate } = useCurrentConversationMutation();
  const { isPublicTaxonomy } = useIsCurrentAudiencePublicTaxonomy();
  const confirm = useConfirmDialog();
  const { data: predictorOptions } = useQuery({
    queryKey: ["predictors"],
    queryFn: () => API.getPredictorAttributes(""),
    select: (data) =>
      data?.map((item) => ({
        label: item.transformed,
        value: item.original,
      })),
  });

  const [isPredictorsModalOpen, setIsPredictorsModalOpen] = useState(false);

  const appliedPredictors = useMemo(
    () => conversation?.audience.predictors,
    [conversation?.audience.predictors]
  );

  const appliedPredictorsLabeled = useMemo(
    () =>
      appliedPredictors?.map((item) => ({
        label: transformPredictorAttribute(item),
        value: item,
      })),
    [appliedPredictors]
  );

  const { data: suggestedPredictors, isLoading: suggestedLoading } = useQuery({
    queryKey: [
      "suggested-predictors",
      conversationId,
      appliedPredictors?.length || conversation?.audience?.keywords?.length
        ? "enhanced-query"
        : "datasource-insights",
    ],
    queryFn: () => {
      if (!conversationId) throw new Error("No conversation ID");

      if (
        appliedPredictors?.length ||
        conversation?.audience?.keywords?.length
      ) {
        return API.getEnhancedQuery(conversationId, {
          field: "categories",
          metric: "overindex",
          type: "bar",
        });
      } else {
        return API.getDataSourceInsightsQuery(conversationId, {
          field: "categories",
          metric: "overindex",
          type: "bar",
        });
      }
    },
    refetchOnWindowFocus: false,
    select: (data) => {
      const filteredSuggested = data?.selectedData?.filter(
        (item) => !appliedPredictors?.includes(item)
      );
      return filteredSuggested?.slice(0, 5) || [];
    },
    enabled: !!conversationId,
  });

  const handleAddPredictor = () => {
    setIsPredictorsModalOpen(!isPredictorsModalOpen);
  };

  const closedText = appliedPredictors?.length
    ? `${appliedPredictors.length} applied`
    : "No predictors yet";

  if (!conversation) return null;
  if (isPublicTaxonomy) return null;

  const handleEdit = async (
    key: string,
    value: string | string[] | boolean | undefined
  ) => {
    const newConversation = {
      ...conversation,
      audience: { ...conversation.audience, [key]: value },
    };
    mutate(newConversation);
  };

  const handleClearAll = () => {
    if (!appliedPredictors?.length) {
      toast.info("No predictors to clear");
      return;
    }

    confirm({
      title: "Clear all predictors",
      description:
        "Are you sure you want to clear all predictors? This action cannot be undone.",
      onConfirm: () => {
        handleEdit("predictors", []);
        toast.success("All predictors cleared");
      },
    });
  };

  return (
    <>
      <Card
        label="Predictors by Predactiv"
        tooltip="Intelligent Behavioral Signals Powered by Machine Learning"
        data-cy="intelligent-ml-signals-container"
        actions={
          !isPublicTaxonomy
            ? [
                {
                  id: "add",
                  label: "Add Predictors",
                  onClick: handleAddPredictor,
                },
              ]
            : []
        }
        closedText={closedText}
        onOpenChange={wrappedOnOpenChange}
        {...props}
      >
        <AppliedSuggestedPanel
          sufix="predictors"
          appliedControlClassName="min-w-full"
          applied={appliedPredictorsLabeled}
          appliedOptions={predictorOptions}
          appliedDisabled={isPublicTaxonomy}
          suggested={suggestedPredictors?.map((item) => ({
            label: transformPredictorAttribute(item),
            value: item,
          }))}
          suggestedLoading={suggestedLoading}
          suggestedDisabled={isPublicTaxonomy}
          onAppliedChange={(items) =>
            handleEdit(
              "predictors",
              items?.map((item) => String(item.value)) || []
            )
          }
          onClearAll={handleClearAll}
        />
      </Card>
      {isPredictorsModalOpen && (
        <PredictorAttributesModal
          predictors={appliedPredictors}
          onConfirm={handleEdit}
          open={isPredictorsModalOpen}
          onOpenChange={setIsPredictorsModalOpen}
        />
      )}
    </>
  );
};

export default IntelligentMLSignalsCard;
