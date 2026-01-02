// hooks/useUpdateConversation.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { getConversationQueryKey } from "@/queries/conversation";

export const useConversationMutation = (
  conversationId: string,
  onUpdateAudience?: () => void
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newConversation: Conversation) =>
      API.updateConversation(conversationId, newConversation),

    mutationKey: ["conversation", conversationId],

    onMutate: (newConversation) => {
      const oldConversation = queryClient.getQueryData<Conversation>(
        getConversationQueryKey(conversationId)
      );

      queryClient.setQueryData(
        getConversationQueryKey(conversationId),
        newConversation
      );

      return { oldConversation, newConversation };
    },

    onError: (_, __, context) => {
      queryClient.setQueryData(
        getConversationQueryKey(conversationId),
        context?.oldConversation
      );
      toast.error("There was an issue updating the audience definition.");
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["audienceSize", conversationId],
      });
      queryClient.invalidateQueries({
        queryKey: getConversationQueryKey(conversationId),
      });
      queryClient.invalidateQueries({
        queryKey: ["suggested-predictors", conversationId],
      });
      queryClient.invalidateQueries({
        queryKey: ["keywordSizes", conversationId],
      });
      queryClient.invalidateQueries({
        queryKey: ["taxonomy-conversation"],
      });

      if (onUpdateAudience) {
        onUpdateAudience();
      }
    },

    retry: 3,
  });
};
