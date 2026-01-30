import { useParams, useLocation } from "react-router";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import {
  getConversationQueryKey,
  getTaxonomyConversationQueryKey,
} from "@/queries/conversation";

/**
 * Provides utilities for working with conversations across regular and taxonomy routes.
 * Abstracts route-specific logic for query keys and API calls.
 */
export function useConversationRoute() {
  const params = useParams();
  const pathname = useLocation().pathname;

  const taxonomyId = params.id as string;
  const audienceId = params.audienceId as string;
  const isTaxonomyRoute = pathname.includes("/taxonomy-management/");

  /** Returns the correct React Query key based on route context. */
  const getQueryKey = (conversationId: string) =>
    isTaxonomyRoute
      ? getTaxonomyConversationQueryKey(taxonomyId, audienceId)
      : getConversationQueryKey(conversationId);

  /** Loads conversation using the appropriate API endpoint. */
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
