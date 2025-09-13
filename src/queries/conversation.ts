import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";

export const getConversationQueryKey = (conversationId: string) => [
  "conversation",
  conversationId,
];

export const getTaxonomyConversationQueryKey = (taxonomyId: string, nodeId: string) => [
  "taxonomy-conversation",
  taxonomyId,
  nodeId,
];

export const useConversationQuery = (conversationId: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: getConversationQueryKey(conversationId),
    queryFn: () => API.loadConversation(conversationId),
    enabled: !!conversationId && enabled,
  });
};

export const useTaxonomyConversationQuery = (taxonomyId: string, nodeId: string) => {
  return useQuery({
    queryKey: getTaxonomyConversationQueryKey(taxonomyId, nodeId),
    queryFn: () => API.getConversationFromTaxonomyNode(taxonomyId, nodeId),
    enabled: !!taxonomyId && !!nodeId,
  });
};
