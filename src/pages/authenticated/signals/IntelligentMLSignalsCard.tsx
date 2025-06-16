import { useQuery } from "@tanstack/react-query";
import React, { useMemo } from "react";
import { useParams } from "react-router";

import AppliedSuggestedPanel from "@/components/AppliedSuggestedPanel";
import Card, { CardProps } from "@/components/Card";
import { useConversationMutation } from "@/hooks/useConversationMutation";
import { transformPredictorAttribute } from "@/lib/predictors";
import { API } from "@/lib/services/api";
import { useConversationQuery } from "@/queries/conversation";

const IntelligentMLSignalsCard: React.FC<Omit<CardProps, "children">> = (
  props
) => {
  const params = useParams();
  const conversationId = params.id as string;

  const { data: conversation } = useConversationQuery(conversationId);
  const { mutate } = useConversationMutation(conversationId);
  const { data: predictorOptions } = useQuery({
    queryKey: ["predictors"],
    queryFn: () => API.getPredictorAttributes(""),
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    select: (data) =>
      data?.map((item) => ({
        label: item.transformed,
        value: item.original,
      })),
  });

  const appliedPredictors = useMemo(
    () =>
      conversation?.audience.predictors?.map((item) => ({
        label: transformPredictorAttribute(item),
        value: item,
      })),
    [conversation?.audience.predictors]
  );

  const { data: suggestedPredictors } = useQuery({
    queryKey: ["suggested-predictors", conversationId],
    queryFn: () => {
      if (appliedPredictors?.length) {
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
        (item) => !appliedPredictors?.map((p) => p.value).includes(item)
      );
      return filteredSuggested?.slice(0, 5) || [];
    },
    enabled: !!conversationId,
  });

  if (!conversation) return null;

  const handleEdit = async (
    key: string,
    value: string | string[] | boolean
  ) => {
    const newConversation = {
      ...conversation,
      audience: { ...conversation.audience, [key]: value },
    };
    mutate(newConversation);
  };

  const handleAddSuggestedKeyword = (keyword: string) => {
    const newConversation = {
      ...conversation,
      audience: {
        ...conversation.audience,
        keywords: [...(conversation.audience.keywords || []), keyword],
        suggested_keywords: conversation.audience.suggested_keywords!.filter(
          (k) => k !== keyword
        ),
      },
    };

    mutate(newConversation);
  };

  return (
    <>
      <Card
        label="Intelligent ML Signals"
        tooltip="Intelligent Behavioral Signals Powered by Machine Learning"
        data-cy="intelligent-ml-signals-container"
        actions={[{ id: "add", label: "Add Predictors" }]}
        {...props}
      >
        <AppliedSuggestedPanel
          sufix="predictors"
          applied={appliedPredictors}
          appliedOptions={predictorOptions}
          suggested={suggestedPredictors?.map((item) => ({
            label: transformPredictorAttribute(item),
            value: item,
          }))}
          onAppliedChange={(items) => {
            handleEdit(
              "predictors",
              items.map((item) => item.value)
            );
          }}
          onSuggestedAdd={handleAddSuggestedKeyword}
        />
      </Card>
    </>
  );
};

export default IntelligentMLSignalsCard;
