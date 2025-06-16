import { Blend } from "lucide-react";
import React from "react";
import { useParams } from "react-router";

import Card, { CardProps } from "@/components/Card";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { useConversationQuery } from "@/queries/conversation";

import IntelligentMLSignalsCard from "./IntelligentMLSignalsCard";
import KeywordsCard from "./KeywordsCard";

const SignalsCard: React.FC<Omit<CardProps, "children">> = (props) => {
  const params = useParams();
  const conversationId = params.id as string;

  const featureFlags = useOrganizationFeatureFlags();
  const { data: conversation } = useConversationQuery(conversationId);

  if (!conversation) return null;

  return (
    <Card
      headerClassName="pr-2"
      contentClassName="px-2 gap-1"
      label="Signals"
      icon={<Blend size={16} />}
      tooltip="Quickly explain what are Signals"
      {...props}
    >
      <KeywordsCard
        variant="inner"
        collapsible
        defaultOpen={!!conversation.audience.keywords?.length}
      />
      {featureFlags?.predictors === true && (
        <IntelligentMLSignalsCard
          variant="inner"
          collapsible
          defaultOpen={false}
        />
      )}
    </Card>
  );
};

export default SignalsCard;
