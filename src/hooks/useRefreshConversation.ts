import { useQueryClient } from "@tanstack/react-query";

import { useConversationRoute } from "@/hooks/useConversationRoute";

/**
 * Returns a function that explicitly fetches the latest conversation from the
 * server, updates the React Query cache, and invalidates the audience size
 * query so it refetches with fresh data.
 *
 * This bypasses `staleTime: Infinity` by using `setQueryData` directly instead
 * of relying on `invalidateQueries` alone.
 */
export function useRefreshConversation() {
  const queryClient = useQueryClient();
  const { getQueryKey, loadConversation } = useConversationRoute();

  return async (conversationId: string) => {
    const updatedConversation = await loadConversation(conversationId);

    queryClient.setQueryData(
      getQueryKey(conversationId),
      () => updatedConversation
    );

    queryClient.invalidateQueries({
      queryKey: ["audienceSize", conversationId],
    });

    return updatedConversation;
  };
}
