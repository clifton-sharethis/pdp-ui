import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, useParams } from "react-router";
import { toast } from "sonner";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { getConversationQueryKey, getTaxonomyConversationQueryKey } from "@/queries/conversation";

export const useCurrentConversationMutation = (onUpdateAudience?: () => void) => {
  const queryClient = useQueryClient();
  const params = useParams();
  const pathname = useLocation().pathname;
  
  const taxonomyId = params.id as string;
  const audienceId = params.audienceId as string;
  const isTaxonomyRoute = pathname.includes('/taxonomy-management/');

  return useMutation({
    mutationFn: (newConversation: Conversation) => {
      // Clear suggestions when audience changes to force regeneration on next "Manage" click
      const conversationWithClearedSuggestions = {
        ...newConversation,
        suggestions: undefined,
      };

      return API.updateConversation(
        newConversation._id,
        conversationWithClearedSuggestions
      );
    },

    mutationKey: isTaxonomyRoute 
      ? ["taxonomy-conversation-mutation", taxonomyId, audienceId]
      : ["conversation-mutation", taxonomyId || ""],

    onMutate: (newConversation) => {
      const queryKey = isTaxonomyRoute 
        ? getTaxonomyConversationQueryKey(taxonomyId, audienceId)
        : getConversationQueryKey(newConversation._id);
        
      const oldConversation = queryClient.getQueryData<Conversation>(queryKey);

      queryClient.setQueryData(queryKey, newConversation);

      return { oldConversation, newConversation, queryKey };
    },

    onError: (error, _, context) => {
      if (context?.queryKey && context?.oldConversation) {
        queryClient.setQueryData(context.queryKey, context.oldConversation);
      }
      const message =
        error instanceof Error
          ? error.message
          : "There was an issue updating the audience definition.";
      toast.error(message);
    },

    onSuccess: (updatedConversation) => {
      const conversationId = updatedConversation._id;
      const queryKey = isTaxonomyRoute 
        ? getTaxonomyConversationQueryKey(taxonomyId, audienceId)
        : getConversationQueryKey(conversationId);

      queryClient.invalidateQueries({
        queryKey: ["audienceSize", conversationId],
      });
      queryClient.invalidateQueries({
        queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: ["suggested-predictors", conversationId],
      });
      queryClient.invalidateQueries({
        queryKey: ["keywordSizes", conversationId],
      });

      if (onUpdateAudience) {
        onUpdateAudience();
      }
    },

    retry: false,
  });
};