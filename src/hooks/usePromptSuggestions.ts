import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";

interface UsePromptSuggestionsOptions {
  conversation: Conversation;
  enabled?: boolean;
  isStreaming?: boolean;
}

export function usePromptSuggestions({
  conversation,
  enabled = true,
  isStreaming = false,
}: UsePromptSuggestionsOptions) {
  return useQuery<string[]>({
    queryKey: [
      "promptSuggestions",
      conversation._id,
      conversation.history.length,
    ],
    queryFn: async () => {
      const response = await API.getPromptSuggestions(conversation._id);
      return response;
    },
    // Only fetch when NOT streaming and other conditions met
    enabled: enabled && !isStreaming && !!conversation._id && conversation.history.length > 0,
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}
