import { useQuery } from "@tanstack/react-query";
import React, { useMemo } from "react";
import { useParams } from "react-router";

import AppliedSuggestedPanel from "@/components/AppliedSuggestedPanel";
import Card, { CardProps } from "@/components/Card";
import { useConversationMutation } from "@/hooks/useConversationMutation";
import { API } from "@/lib/services/api";
import { useConversationQuery } from "@/queries/conversation";

const KeywordsCard: React.FC<Omit<CardProps, "children" | "closedText">> = (
  props
) => {
  const params = useParams();
  const conversationId = params.id as string;

  const { data: conversation } = useConversationQuery(conversationId);
  const { mutate } = useConversationMutation(conversationId);

  const { data: similarKeywords } = useQuery({
    queryKey: ["similarKeywords", conversation!.audience.keywords],
    queryFn: () =>
      API.fetchSimilarKeywords(conversation!.audience.keywords || []),
    enabled: !!conversation?.audience?.keywords?.length,
  });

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
      return suggested;
    }

    return (
      similarKeywords?.map((value) => ({
        value,
      })) || []
    );
  }, [conversation?.audience.suggested_keywords, similarKeywords]);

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

  return (
    <Card
      headerClassName="pr-2"
      label="Keywords"
      tooltip="Quickly explain what are Keywords"
      data-cy="keywords-container"
      // actions={[{ id: "add", label: "Autoscale Topics" }]}
      closedText={closedText}
      {...props}
    >
      <AppliedSuggestedPanel
        sufix="keywords"
        applied={appliedKeywords}
        suggested={suggestedKeywords}
        onAppliedChange={(items) => {
          handleEdit("keywords", items?.map((item) => item.value) || []);
        }}
      />
    </Card>
  );
};

export default KeywordsCard;
