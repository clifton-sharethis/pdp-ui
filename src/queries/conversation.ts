import { API } from "../lib/services/api";
import { useQuery } from "@tanstack/react-query";

export const getConversationQueryKey = (conversationId: string) => [
  "conversation",
  conversationId,
];

export const useConversationQuery = (conversationId: string) => {
  return useQuery({
    queryKey: getConversationQueryKey(conversationId),
    queryFn: () => API.loadConversation(conversationId),
    enabled: !!conversationId,
  });
};
