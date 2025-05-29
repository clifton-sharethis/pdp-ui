// hooks/useUpdateConversation.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { getConversationQueryKey } from "@/queries/conversation";

export const useConversationMutation = (
  conversation: Conversation,
  onUpdateAudience?: () => void
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newConversation: Conversation) =>
      API.updateConversation(conversation._id, newConversation),

    mutationKey: ["conversation", conversation._id],

    onMutate: (newConversation) => {
      const oldConversation = queryClient.getQueryData<Conversation>(
        getConversationQueryKey(conversation._id)
      );

      queryClient.setQueryData(
        getConversationQueryKey(conversation._id),
        newConversation
      );

      return { oldConversation, newConversation };
    },

    onError: (_, __, context) => {
      queryClient.setQueryData(
        getConversationQueryKey(conversation._id),
        context?.oldConversation
      );
      toast.error("There was an issue updating the audience definition.");
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["audienceSize", conversation._id],
      });
      queryClient.invalidateQueries({
        queryKey: getConversationQueryKey(conversation._id),
      });
      queryClient.invalidateQueries({
        queryKey: ["suggested-predictors", conversation._id],
      });

      if (onUpdateAudience) {
        onUpdateAudience();
      }
    },

    retry: 3,
  });
};
