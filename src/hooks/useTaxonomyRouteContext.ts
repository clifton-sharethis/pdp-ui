import { useParams, useLocation } from "react-router";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import {
  getConversationQueryKey,
  getTaxonomyConversationQueryKey,
} from "@/queries/conversation";

export function useTaxonomyRouteContext() {
  const params = useParams();
  const pathname = useLocation().pathname;

  const taxonomyId = params.id as string;
  const audienceId = params.audienceId as string;
  const isTaxonomyRoute = pathname.includes("/taxonomy-management/");

  const getQueryKey = (conversationId: string) =>
    isTaxonomyRoute
      ? getTaxonomyConversationQueryKey(taxonomyId, audienceId)
      : getConversationQueryKey(conversationId);

  const loadConversation = async (
    conversationId: string
  ): Promise<Conversation> =>
    isTaxonomyRoute
      ? API.getConversationFromTaxonomyNode(taxonomyId, audienceId)
      : API.loadConversation(conversationId);

  return {
    isTaxonomyRoute,
    taxonomyId,
    audienceId,
    getQueryKey,
    loadConversation,
  };
}
