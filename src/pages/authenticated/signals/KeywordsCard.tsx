import { useQuery } from "@tanstack/react-query";
import { ClipboardPaste, Copy } from "lucide-react";
import React, { useMemo, useState } from "react";
import { toast } from "sonner";

import AppliedSuggestedPanel from "@/components/AppliedSuggestedPanel";
import Card, { CardProps } from "@/components/Card";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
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
  const confirm = useConfirmDialog();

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

  const handleCopy = async () => {
    if (!appliedKeywords?.length) {
      toast.info("No keywords to copy");
      return;
    }

    try {
      const keywordsText = appliedKeywords.map((item) => item.value).join(", ");
      await navigator.clipboard.writeText(keywordsText);
      toast.success("Keywords copied to clipboard");
    } catch (error) {
      toast.error("Failed to copy keywords");
      console.error("Copy failed:", error);
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        toast.info("Clipboard is empty");
        return;
      }

      const pastedKeywords = text
        .split(",")
        .map((keyword) => keyword.trim())
        .filter((keyword) => keyword.length > 0);

      if (pastedKeywords.length === 0) {
        toast.info("No valid keywords found in clipboard");
        return;
      }

      const currentKeywords = conversation?.audience.keywords || [];
      const newKeywords = [...currentKeywords];
      let addedCount = 0;

      pastedKeywords.forEach((keyword) => {
        if (!newKeywords.includes(keyword)) {
          newKeywords.push(keyword);
          addedCount++;
        }
      });

      if (addedCount > 0) {
        handleEdit("keywords", newKeywords);
        toast.success(
          `Added ${addedCount} keyword${addedCount > 1 ? "s" : ""}`
        );
      } else {
        toast.info("All keywords already exist");
      }
    } catch (error) {
      toast.error("Failed to paste keywords");
      console.error("Paste failed:", error);
    }
  };

  const handleClearAll = () => {
    if (!appliedKeywords?.length) {
      toast.info("No keywords to clear");
      return;
    }

    confirm({
      title: "Clear all keywords",
      description:
        "Are you sure you want to clear all keywords? This action cannot be undone.",
      onConfirm: () => {
        handleEdit("keywords", []);
        toast.success("All keywords cleared");
      },
    });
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
          !isPublicTaxonomy
            ? [
                ...(featureFlags?.["keyword_autoscale"] === true
                  ? [
                      {
                        id: "autoscale",
                        label: "Autoscale Topics",
                        onClick: handleAutoscale,
                      },
                    ]
                  : []),
                {
                  id: "copy",
                  icon: <Copy size={16} />,
                  onClick: handleCopy,
                  tooltip: "Copy",
                },
                {
                  id: "paste",
                  icon: <ClipboardPaste size={16} />,
                  onClick: handlePaste,
                  tooltip: "Paste",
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
          onClearAll={handleClearAll}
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
