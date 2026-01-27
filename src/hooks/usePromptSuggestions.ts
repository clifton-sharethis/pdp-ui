import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";

interface UsePromptSuggestionsOptions {
  conversation: Conversation;
  thread?: string;
  enabled?: boolean;
  isStreaming?: boolean;
}

export function usePromptSuggestions({
  conversation,
  thread = "main",
  enabled = true,
  isStreaming = false,
}: UsePromptSuggestionsOptions) {
  // Count assistant messages in this thread - only changes when bot responds
  const assistantMessageCount = conversation.history.filter(
    (item) =>
      item.role === "assistant" &&
      (item.thread === thread || (!item.thread && thread === "main"))
  ).length;

  return useQuery<string[]>({
    queryKey: [
      "promptSuggestions",
      conversation._id,
      thread,
      assistantMessageCount,
    ],
    queryFn: async () => {
      const response = await API.getPromptSuggestions(conversation._id, thread);
      return response;
    },
    // Only fetch when NOT streaming and bot has responded at least once
    enabled:
      enabled && !isStreaming && !!conversation._id && assistantMessageCount > 0,
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}
