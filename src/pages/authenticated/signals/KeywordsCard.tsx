import { useQuery } from "@tanstack/react-query";
import React, { useMemo, useState } from "react";

import AppliedSuggestedPanel from "@/components/AppliedSuggestedPanel";
import Card, { CardProps } from "@/components/Card";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { useCurrentConversationMutation } from "@/hooks/useCurrentConversationMutation";
import { useIsCurrentAudiencePublicTaxonomy } from "@/hooks/useIsCurrentAudiencePublicTaxonomy";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { API } from "@/lib/services/api";

import AutoscaleTopicsModal from "./AutoscaleTopicsModal";

const KeywordsCard: React.FC<Omit<CardProps, "children" | "closedText">> = (
  props
) => {
  const featureFlags = useOrganizationFeatureFlags();

  const { data: conversation } = useCurrentConversation();

  const { mutate } = useCurrentConversationMutation();
  const { isPublicTaxonomy } = useIsCurrentAudiencePublicTaxonomy();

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

  const prettifyKeyword = (value: React.ReactNode): React.ReactNode => {
    if (typeof value !== "string") return value;

    // Words that should remain lowercase (except when first word)
    const lowercaseWords = new Set([
      "a",
      "an",
      "and",
      "as",
      "at",
      "but",
      "by",
      "for",
      "if",
      "in",
      "nor",
      "of",
      "on",
      "or",
      "so",
      "the",
      "to",
      "up",
      "yet",
      "with",
      "from",
      "into",
      "onto",
      "upon",
      "over",
      "under",
      "above",
      "below",
      "between",
      "among",
      "through",
      "during",
      "before",
      "after",
      "since",
      "until",
    ]);

    const capitalizeWord = (word: string, isFirst: boolean = false): string => {
      const lowerWord = word.toLowerCase();

      // If word is all uppercase, keep it as is
      if (word === word.toUpperCase() && word.length > 1) {
        return word;
      }
      // If word has internal capitalization, just ensure first letter is capitalized
      if (word.slice(1).match(/[A-Z]/)) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      }
      // If it's a lowercase word and not the first word, keep it lowercase
      if (!isFirst && lowercaseWords.has(lowerWord)) {
        return lowerWord;
      }
      // Otherwise, apply title case
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    };

    return value
      .split(/[_\s]+/) // Split on both underscores and spaces
      .filter((word) => word.length > 0) // Remove empty strings
      .map((word, index) => {
        // Handle slashes within words
        if (word.includes("/")) {
          return word
            .split("/")
            .map((part, partIndex) =>
              capitalizeWord(part, index === 0 && partIndex === 0)
            )
            .join("/");
        }

        return capitalizeWord(word, index === 0);
      })
      .join(" ");
  };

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
          prettifier={prettifyKeyword}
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
