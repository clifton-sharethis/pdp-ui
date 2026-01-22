import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";

interface UsePromptSuggestionsOptions {
  conversation: Conversation;
  enabled?: boolean;
}

export interface PromptSuggestionsResponse {
  suggestions: string[];
  stage: "early" | "mid" | "late";
  reason: string;
}

export function usePromptSuggestions({
  conversation,
  enabled = true,
}: UsePromptSuggestionsOptions) {
  return useQuery<PromptSuggestionsResponse>({
    queryKey: [
      "promptSuggestions",
      conversation._id,
      conversation.history.length,
    ],
    queryFn: async () => {
      const response = await API.getPromptSuggestions(conversation._id);
      return response;
    },
    enabled: enabled && !!conversation._id && conversation.history.length > 0,
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}
