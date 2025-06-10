import React, { useMemo } from "react";
import { useParams } from "react-router";

import AppliedSuggestedPanel from "@/components/AppliedSuggestedPanel";
import Card, { CardProps } from "@/components/Card";
import { useConversationMutation } from "@/hooks/useConversationMutation";
import { useConversationQuery } from "@/queries/conversation";

const KeywordsCard: React.FC<Omit<CardProps, "children">> = (props) => {
  const params = useParams();
  const conversationId = params.id as string;

  const { data: conversation } = useConversationQuery(conversationId);
  const { mutate } = useConversationMutation(conversationId);

  const appliedKeywords = useMemo(
    () =>
      conversation?.audience.keywords?.map((value) => ({
        value,
      })),
    [conversation?.audience.keywords]
  );

  const suggestedKeywords = useMemo(
    () =>
      conversation?.audience.suggested_keywords?.map((value) => ({
        value,
      })),
    [conversation?.audience.suggested_keywords]
  );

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
    <Card
      headerClassName="pr-2"
      label="Keywords"
      tooltip="Quickly explain what are Keywords"
      data-cy="keywords-container"
      // actions={[{ id: "add", label: "Autoscale Topics" }]}
      {...props}
    >
      <AppliedSuggestedPanel
        sufix="keywords"
        applied={appliedKeywords}
        suggested={suggestedKeywords}
        onAppliedChange={(items) => {
          handleEdit(
            "keywords",
            items.map((item) => item.value)
          );
        }}
        onSuggestedAdd={handleAddSuggestedKeyword}
      />
    </Card>
  );
};

export default KeywordsCard;
