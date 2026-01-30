import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardPaste, Copy, Upload } from "lucide-react";
import React, { useMemo, useState } from "react";
import { toast } from "sonner";

import AppliedSuggestedPanel from "@/components/AppliedSuggestedPanel";
import Card, { CardProps } from "@/components/Card";
import UploadModal from "@/components/UploadModal";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { useConversationRoute } from "@/hooks/useConversationRoute";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { useCurrentConversationMutation } from "@/hooks/useCurrentConversationMutation";
import { useIsCurrentAudiencePublicTaxonomy } from "@/hooks/useIsCurrentAudiencePublicTaxonomy";
import { useKeywordSizes } from "@/hooks/useKeywordSizes";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { parseLines } from "@/lib/csvParser";
import {
  mergeKeywords,
  prettifyKeyword,
  separateKeywordsBySize,
} from "@/lib/keywordUtils";
import { API } from "@/lib/services/api";

import AutoscaleTopicsModal from "./AutoscaleTopicsModal";

const KeywordsCard: React.FC<Omit<CardProps, "children" | "closedText">> = (
  props
) => {
  // MARK: resources
  const queryClient = useQueryClient();
  const { getQueryKey } = useConversationRoute();

  // MARK: stores
  const featureFlags = useOrganizationFeatureFlags();
  const confirm = useConfirmDialog();

  // MARK: state
  const [autoscaleModalOpen, setAutoscaleModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  // MARK: queries
  const { isPublicTaxonomy } = useIsCurrentAudiencePublicTaxonomy();
  const { data: conversation } = useCurrentConversation();
  const { data: similarKeywords, isLoading: similarKeywordsLoading } = useQuery(
    {
      queryKey: ["similarKeywords", conversation!.audience.keywords],
      queryFn: () =>
        API.fetchSimilarKeywords(conversation!.audience.keywords || []),
      enabled: !!conversation?.audience?.keywords?.length,
    }
  );

  // Ref to get fresh conversation data in callbacks (avoids stale closures)
  const conversationRef = React.useRef(conversation);
  conversationRef.current = conversation;

  // MARK: memos
  const appliedKeywords = useMemo(() => {
    const keywords = conversation?.audience.keywords || [];
    const uniqueKeywords = Array.from(new Set(keywords));
    return uniqueKeywords.map((value) => ({ value }));
  }, [conversation?.audience.keywords]);

  const unfilteredSuggestedKeywords = useMemo(() => {
    const suggestedFromConversation =
      conversation?.audience.suggested_keywords || [];
    const uniqueSuggestedFromConversation = Array.from(
      new Set(suggestedFromConversation)
    );

    if (uniqueSuggestedFromConversation.length > 0) {
      const filteredSuggested = uniqueSuggestedFromConversation
        .map((value) => ({ value }))
        .filter(
          (item) =>
            !appliedKeywords?.find((applied) => applied.value === item.value)
        );

      if (filteredSuggested.length > 0) {
        return filteredSuggested;
      }
    }

    const uniqueSimilarKeywords = Array.from(new Set(similarKeywords || []));
    return uniqueSimilarKeywords
      .map((value) => ({ value }))
      .filter(
        (item) =>
          !appliedKeywords?.find((applied) => applied.value === item.value)
      );
  }, [
    conversation?.audience.suggested_keywords,
    similarKeywords,
    appliedKeywords,
  ]);

  const allKeywords = useMemo(() => {
    const applied = appliedKeywords?.map((item) => String(item.value)) || [];
    const suggested =
      unfilteredSuggestedKeywords?.map((item) => String(item.value)) || [];
    return Array.from(new Set([...applied, ...suggested]));
  }, [appliedKeywords, unfilteredSuggestedKeywords]);

  // Query depends on allKeywords memo
  const { keywordSizes, loadingSizes } = useKeywordSizes(allKeywords);

  const {
    validAppliedKeywords,
    excludedAppliedKeywords,
    pendingAppliedCount,
    appliedSizesReady,
  } = useMemo(() => {
    const { valid, excluded, pending, isReady } = separateKeywordsBySize(
      appliedKeywords,
      keywordSizes,
      loadingSizes
    );
    return {
      validAppliedKeywords: valid,
      excludedAppliedKeywords: excluded,
      pendingAppliedCount: pending?.length ?? 0,
      appliedSizesReady: isReady,
    };
  }, [appliedKeywords, keywordSizes, loadingSizes]);

  const { suggestedKeywords, excludedKeywords } = useMemo(() => {
    if (!unfilteredSuggestedKeywords?.length) {
      return { suggestedKeywords: undefined, excludedKeywords: undefined };
    }

    if (loadingSizes) {
      return {
        suggestedKeywords: unfilteredSuggestedKeywords,
        excludedKeywords: undefined,
      };
    }

    const valid: typeof unfilteredSuggestedKeywords = [];
    const excluded: typeof unfilteredSuggestedKeywords = [];

    unfilteredSuggestedKeywords.forEach((item) => {
      const size = keywordSizes[String(item.value)];
      if (size === undefined || size > 0) {
        valid.push(item);
      } else {
        excluded.push(item);
      }
    });

    return {
      suggestedKeywords: valid.length > 0 ? valid : undefined,
      excludedKeywords: excluded.length > 0 ? excluded : undefined,
    };
  }, [unfilteredSuggestedKeywords, keywordSizes, loadingSizes]);

  const closedText = useMemo(
    () =>
      appliedKeywords?.length
        ? `${appliedKeywords.length} applied`
        : "No keywords yet",
    [appliedKeywords?.length]
  );

  // MARK: mutations
  const { mutate } = useCurrentConversationMutation();

  if (!conversation) return null;

  // MARK: handlers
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
      const newKeywords = mergeKeywords(currentKeywords, pastedKeywords);
      const addedKeywords = pastedKeywords.filter(
        (kw) => !currentKeywords.includes(kw)
      );

      if (addedKeywords.length > 0) {
        // Call /apply with additions for manual changes (fire-and-forget)
        if (conversation?._id) {
          API.applyConversationAction(conversation._id, {
            thread: "keywords",
            delta: {
              additions: addedKeywords,
            },
          }).catch((error) => {
            console.error("Failed to apply keyword additions:", error);
          });
        }

        handleEdit("keywords", newKeywords);
        toast.success(
          `Added ${addedKeywords.length} keyword${addedKeywords.length > 1 ? "s" : ""}`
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
      onConfirm: async () => {
        // Use ref to get the latest conversation value (avoids stale closure)
        const currentConversation = conversationRef.current;
        const currentKeywords = currentConversation?.audience.keywords || [];

        if (!currentKeywords.length || !currentConversation?._id) {
          toast.info("No keywords to clear");
          return;
        }

        try {
          const updatedConversation = await API.applyConversationAction(
            currentConversation._id,
            {
              thread: "keywords",
              delta: {
                removals: currentKeywords,
              },
            }
          );

          // Update cache with the server response
          queryClient.setQueryData(
            getQueryKey(currentConversation._id),
            updatedConversation
          );

          queryClient.invalidateQueries({
            queryKey: ["audienceSize", currentConversation._id],
          });
          queryClient.invalidateQueries({
            queryKey: ["keywordSizes", currentConversation._id],
          });

          toast.success("All keywords cleared");
        } catch (error) {
          console.error("Failed to clear keywords:", error);
          toast.error("Failed to clear keywords. Please try again.");
        }
      },
    });
  };

  const handleUploadFile = async (file: File) => {
    setUploadModalOpen(false);

    try {
      const uploadedKeywords = await parseLines(file);

      if (uploadedKeywords.length === 0) {
        toast.info("No valid keywords found in file");
        return;
      }

      const currentKeywords = conversation?.audience.keywords || [];
      const newKeywords = mergeKeywords(currentKeywords, uploadedKeywords);
      const addedKeywords = uploadedKeywords.filter(
        (kw) => !currentKeywords.includes(kw)
      );

      if (addedKeywords.length > 0) {
        // Call /apply with additions for manual changes (fire-and-forget)
        if (conversation?._id) {
          API.applyConversationAction(conversation._id, {
            thread: "keywords",
            delta: {
              additions: addedKeywords,
            },
          }).catch((error) => {
            console.error("Failed to apply keyword additions:", error);
          });
        }

        handleEdit("keywords", newKeywords);
        toast.success(
          `Added ${addedKeywords.length} keyword${addedKeywords.length > 1 ? "s" : ""} from file`
        );
      } else {
        toast.info("All keywords from file already exist");
      }
    } catch (error) {
      toast.error("Failed to parse keywords from file");
      console.error("Upload failed:", error);
    }
  };

  // MARK: render
  return (
    <>
      <Card
        contentClassName="gap-0"
        headerClassName="pr-2"
        label="Keywords"
        tooltip="Keywords are interest-based terms that reflect what users have searched, viewed, or engaged with."
        data-cy="keywords-container"
        actions={
          !isPublicTaxonomy
            ? [
                {
                  id: "upload",
                  icon: <Upload size={16} />,
                  onClick: () => setUploadModalOpen(true),
                  tooltip: "Import keywords from CSV file",
                },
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
                ...(featureFlags?.["keyword_autoscale"] === true
                  ? [
                      {
                        id: "autoscale",
                        label: "Autoscale Topics",
                        onClick: handleAutoscale,
                      },
                    ]
                  : []),
              ]
            : []
        }
        closedText={closedText}
        {...props}
      >
        <AppliedSuggestedPanel
          sufix="keywords"
          prettifier={prettifyKeyword}
          applied={validAppliedKeywords}
          excludedApplied={excludedAppliedKeywords}
          appliedLoading={!appliedSizesReady && !validAppliedKeywords?.length}
          pendingAppliedCount={pendingAppliedCount}
          appliedDisabled={isPublicTaxonomy}
          suggested={suggestedKeywords}
          excluded={excludedKeywords}
          suggestedLoading={similarKeywordsLoading}
          suggestedDisabled={isPublicTaxonomy}
          onAppliedChange={(items) => {
            const newKeywords = items?.map((item) => String(item.value)) || [];
            const deduplicatedKeywords = mergeKeywords(newKeywords, []);
            const currentKeywords = conversation?.audience.keywords || [];

            // Calculate delta for manual changes
            const addedKeywords = deduplicatedKeywords.filter(
              (kw) => !currentKeywords.includes(kw)
            );
            const removedKeywords = currentKeywords.filter(
              (kw) => !deduplicatedKeywords.includes(kw)
            );

            // Call /apply with delta for manual changes (fire-and-forget)
            if (
              (addedKeywords.length > 0 || removedKeywords.length > 0) &&
              conversation?._id
            ) {
              API.applyConversationAction(conversation._id, {
                thread: "keywords",
                delta: {
                  ...(addedKeywords.length > 0 && { additions: addedKeywords }),
                  ...(removedKeywords.length > 0 && {
                    removals: removedKeywords,
                  }),
                },
              }).catch((error) => {
                console.error("Failed to apply keyword changes:", error);
              });
            }

            handleEdit("keywords", deduplicatedKeywords);
          }}
          onClearAll={handleClearAll}
          keywordSizes={keywordSizes}
          loadingSizes={loadingSizes}
        />
        <AutoscaleTopicsModal
          open={autoscaleModalOpen}
          onOpenChange={setAutoscaleModalOpen}
          conversation={conversation}
          onApply={(keywords) => {
            const currentKeywords = conversation.audience.keywords ?? [];
            const newKeywords = mergeKeywords(currentKeywords, keywords);
            handleEdit("keywords", newKeywords);
            setAutoscaleModalOpen(false);
          }}
        />
      </Card>
      <UploadModal
        open={uploadModalOpen}
        onOpenChange={setUploadModalOpen}
        supportedExtensions={["csv"]}
        onSelect={handleUploadFile}
      />
    </>
  );
};

export default KeywordsCard;
