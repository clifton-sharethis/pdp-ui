import { useQuery } from "@tanstack/react-query";
import React, { useMemo, useState } from "react";
import { useParams } from "react-router";

import AppliedSuggestedPanel from "@/components/AppliedSuggestedPanel";
import Card, { CardProps } from "@/components/Card";
import { useConversationMutation } from "@/hooks/useConversationMutation";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { API } from "@/lib/services/api";
import { useConversationQuery } from "@/queries/conversation";

import AutoscaleTopicsModal from "./AutoscaleTopicsModal";

const KeywordsCard: React.FC<Omit<CardProps, "children" | "closedText">> = (
  props
) => {
  const params = useParams();
  const conversationId = params.id as string;

  const featureFlags = useOrganizationFeatureFlags();

  const { data: conversation } = useConversationQuery(conversationId);
  const { mutate } = useConversationMutation(conversationId);

  const { data: similarKeywords, isLoading: similarKeywordsLoading } = useQuery(
    {
      queryKey: ["similarKeywords", conversation!.audience.keywords],
      queryFn: () =>
        API.fetchSimilarKeywords(conversation!.audience.keywords || []),
      enabled: !!conversation?.audience?.keywords?.length,
    }
  );

  const [autoscaleModalOpen, setAutoscaleModalOpen] = useState(false);

  const appliedKeywords = useMemo(
    () =>
      conversation?.audience.keywords?.map((value) => ({
        value,
      })),
    [conversation?.audience.keywords]
  );

  const suggestedKeywords = useMemo(() => {
    const suggested = conversation?.audience.suggested_keywords?.map(
      (value) => ({
        value,
      })
    );

    if (suggested?.length) {
      const filteredSuggested = suggested.filter(
        (item) =>
          !appliedKeywords?.find((applied) => applied.value === item.value)
      );

      if (filteredSuggested.length > 0) {
        return filteredSuggested;
      }
    }

    return (
      similarKeywords
        ?.map((value) => ({
          value,
        }))
        .filter(
          (item) =>
            !appliedKeywords?.find((applied) => applied.value === item.value)
        ) || []
    );
  }, [
    conversation?.audience.suggested_keywords,
    similarKeywords,
    appliedKeywords,
  ]);

  const closedText = appliedKeywords?.length
    ? `${appliedKeywords.length} applied`
    : "No keywords yet";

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

  const handleAutoscale = () => {
    setAutoscaleModalOpen(true);
  };

  return (
    <>
      <Card
        contentClassName="gap-0"
        headerClassName="pr-2"
        label="Keywords"
        tooltip="Quickly explain what are Keywords"
        data-cy="keywords-container"
        actions={
          featureFlags?.["keyword_autoscale"] === true
            ? [
                {
                  id: "add",
                  label: "Autoscale Topics",
                  onClick: handleAutoscale,
                },
              ]
            : []
        }
        closedText={closedText}
        {...props}
      >
        <AppliedSuggestedPanel
          sufix="keywords"
          applied={appliedKeywords}
          suggested={suggestedKeywords}
          suggestedLoading={similarKeywordsLoading}
          onAppliedChange={(items) => {
            handleEdit("keywords", items?.map((item) => String(item.value)) || []);
          }}
        />
        <AutoscaleTopicsModal
          open={autoscaleModalOpen}
          onOpenChange={setAutoscaleModalOpen}
          conversation={conversation}
          onApply={(keywords) => {
            const currentKeywords = [...(conversation.audience.keywords ?? [])];
            const newKeywords = [...currentKeywords, ...keywords];
            handleEdit("keywords", newKeywords);
            setAutoscaleModalOpen(false);
          }}
        />
      </Card>
    </>
  );
};

export default KeywordsCard;
