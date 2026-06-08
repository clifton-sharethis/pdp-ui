import { QueryClient, useQueryClient } from "@tanstack/react-query";

import { useConversationRoute } from "@/hooks/useConversationRoute";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { ActionDelta } from "@/models/HistoryItem/Common";

interface ApplyActionPayload {
  thread: string;
  action_id?: string;
  delta?: ActionDelta;
  source_conversation_id?: string;
  data_source_id?: string;
  auto_apply?: boolean;
}

interface ApplyActionCallOptions {
  onOptimisticUpdate?: (
    queryKey: readonly unknown[],
    queryClient: QueryClient
  ) => (() => void) | void;
}

export function useApplyConversationChanges() {
  const queryClient = useQueryClient();
  const { data: conversation } = useCurrentConversation();
  const { getQueryKey, loadConversation } = useConversationRoute();

  const applyChanges = async (
    payload: ApplyActionPayload,
    callOptions?: ApplyActionCallOptions
  ): Promise<Conversation> => {
    if (!conversation?._id) {
      throw new Error("No conversation loaded");
    }

    const conversationId = conversation._id;
    const queryKey = getQueryKey(conversationId);

    // Optimistic update (opt-in)
    const rollback = callOptions?.onOptimisticUpdate?.(queryKey, queryClient);

    try {
      await API.applyConversationAction(conversationId, payload);

      const updated = await loadConversation(conversationId);
      queryClient.setQueryData(queryKey, () => updated);

      queryClient.invalidateQueries({
        queryKey: ["audienceSize", conversationId],
      });

      return updated;
    } catch (error) {
      if (rollback) rollback();
      throw error;
    }
  };

  return { applyChanges };
}
