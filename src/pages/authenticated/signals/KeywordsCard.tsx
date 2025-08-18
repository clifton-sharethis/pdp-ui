import { useQuery } from "@tanstack/react-query";
import React, { useMemo, useState } from "react";

import AppliedSuggestedPanel from "@/components/AppliedSuggestedPanel";
import Card, { CardProps } from "@/components/Card";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { useCurrentConversationMutation } from "@/hooks/useCurrentConversationMutation";
import { useIsPublicTaxonomy } from "@/hooks/useIsPublicTaxonomy";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { API } from "@/lib/services/api";

import AutoscaleTopicsModal from "./AutoscaleTopicsModal";

const KeywordsCard: React.FC<Omit<CardProps, "children" | "closedText">> = (
  props
) => {
  const featureFlags = useOrganizationFeatureFlags();

  const { data: conversation } = useCurrentConversation();

  const { mutate } = useCurrentConversationMutation();
  const { isPublicTaxonomy } = useIsPublicTaxonomy();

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
          featureFlags?.["keyword_autoscale"] === true && !isPublicTaxonomy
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
          appliedDisabled={isPublicTaxonomy}
          suggested={suggestedKeywords}
          suggestedLoading={similarKeywordsLoading}
          suggestedDisabled={isPublicTaxonomy}
          onAppliedChange={(items) => {
            handleEdit(
              "keywords",
              items?.map((item) => String(item.value)) || []
            );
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
