import { Blend } from "lucide-react";
import React, { useEffect, useState } from "react";

import Card, { CardProps } from "@/components/Card";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";

import IntelligentMLSignalsCard from "./IntelligentMLSignalsCard";
import KeywordsCard from "./KeywordsCard";

const SignalsCard: React.FC<Omit<CardProps, "children">> = (props) => {
  const featureFlags = useOrganizationFeatureFlags();
  const { data: conversation } = useCurrentConversation();

  const [keywordsOpen, setKeywordsOpen] = useState(
    !!conversation?.audience.keywords?.length
  );

  useEffect(
    function refreshKeywordsOpen() {
      if (keywordsOpen === false && !!conversation?.audience.keywords?.length) {
        setKeywordsOpen(true);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [conversation?.audience.keywords?.length]
  );

  const [predictorsOpen, setPredictorsOpen] = useState(
    !!conversation?.audience.predictors?.length
  );

  const handlePredictorsOpenChange = (open: boolean) => {
    setPredictorsOpen(open);
  };

  useEffect(
    function refreshPredictorsOpen() {
      if (
        predictorsOpen === false &&
        !!conversation?.audience.predictors?.length
      ) {
        setPredictorsOpen(true);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [conversation?.audience.predictors?.length]
  );

  if (!conversation) return null;

  return (
    <Card
      headerClassName="pr-2"
      contentClassName="px-2 gap-1"
      label="Signals"
      icon={<Blend size={16} />}
      tooltip="Signals are the behavioral or intent-based indicators used to define your target audience, such as keywords, predictors, or taxonomy segments."
      {...props}
    >
      <KeywordsCard
        variant="inner"
        collapsible
        open={keywordsOpen}
        onOpenChange={setKeywordsOpen}
      />
      {featureFlags?.predictors === true && (
        <IntelligentMLSignalsCard
          variant="inner"
          collapsible
          open={predictorsOpen}
          onOpenChange={handlePredictorsOpenChange}
        />
      )}
    </Card>
  );
};

export default SignalsCard;
