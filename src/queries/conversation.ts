import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";

export const getConversationQueryKey = (conversationId: string) => [
  "conversation",
  conversationId,
];

export const getTaxonomyConversationQueryKey = (
  taxonomyId: string,
  nodeId: string
) => ["taxonomy-conversation", taxonomyId, nodeId];

export const getKeywordSizesQueryKey = (
  conversationId: string,
  keywords?: string[],
  datasourceId?: string
) => {
  return ["keywordSizes", conversationId, datasourceId, keywords];
};

export const useConversationQuery = (
  conversationId: string,
  enabled: boolean = true
) => {
  return useQuery({
    queryKey: getConversationQueryKey(conversationId),
    queryFn: () => API.loadConversation(conversationId),
    enabled: !!conversationId && enabled,
    // Prevent automatic refetches that would overwrite optimistic updates during message sending.
    // We manually update the cache via queryClient.setQueryData in ConversationPrompt.tsx
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
};

export const useTaxonomyConversationQuery = (
  taxonomyId: string,
  nodeId: string
) => {
  return useQuery({
    queryKey: getTaxonomyConversationQueryKey(taxonomyId, nodeId),
    queryFn: () => API.getConversationFromTaxonomyNode(taxonomyId, nodeId),
    enabled: !!taxonomyId && !!nodeId,
    // Prevent automatic refetches that would overwrite optimistic updates during message sending.
    // We manually update the cache via queryClient.setQueryData in ConversationPrompt.tsx
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
};
