import { useMemo } from "react";

import { Conversation } from "@/models/Conversation";

export function useIsEmptyConversation(
  conversation: Conversation | undefined,
  predictorsEnabled: boolean | undefined
) {
  return useMemo(
    () =>
      checkIsKeywordsEmpty(conversation) &&
      checkIsModelsEmpty(conversation) &&
      checkIsPredictorsEmpty(conversation, predictorsEnabled) &&
      checkIsPurchaseBasedDataEmpty(conversation) &&
      checkIsOnlyCountryFilters(conversation),
    [conversation, predictorsEnabled]
  );
}

function checkIsKeywordsEmpty(conversation: Conversation | undefined) {
  return (
    !conversation?.audience.keywords ||
    conversation.audience.keywords.length === 0
  );
}

function checkIsPredictorsEmpty(
  conversation: Conversation | undefined,
  predictorsEnabled: boolean | undefined
) {
  if (predictorsEnabled !== true) return true;

  return (
    !conversation?.audience.predictors ||
    conversation.audience.predictors.length === 0
  );
}

function checkIsModelsEmpty(conversation: Conversation | undefined) {
  return (
    !conversation?.audience.models || conversation.audience.models.length === 0
  );
}

function checkIsPurchaseBasedDataEmpty(
  conversation: Conversation | undefined
) {
  const pbd = conversation?.audience.purchase_based_data;
  if (!pbd) return true;

  return (
    (!pbd.brands || pbd.brands.length === 0) &&
    (!pbd.categories || pbd.categories.length === 0) &&
    (!pbd.lifestyles || pbd.lifestyles.length === 0)
  );
}

function checkIsOnlyCountryFilters(conversation: Conversation | undefined) {
  const filters = conversation?.audience?.filters;
  if (!filters) return true;

  if (Object.keys(filters).length > 1) return false;

  if (!filters.countries) return false;

  return true;
}
