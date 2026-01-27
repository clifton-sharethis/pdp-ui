import { ChevronRight, HelpCircle, Loader2 } from "lucide-react";

import Card from "@/components/Card";
import SparklesCheckedIcon from "@/components/SparklesCheckedIcon";
import { usePromptSuggestions } from "@/hooks/usePromptSuggestions";
import { cn } from "@/lib/utils";
import { Conversation } from "@/models/Conversation";

import { useReplyMessage } from "./ConversationPrompt";

interface PromptSuggestionsProps {
  className?: string;
  conversation: Conversation;
  thread?: string;
  disabled?: boolean;
}


const PromptSuggestions: React.FC<PromptSuggestionsProps> = ({
  className,
  conversation,
  thread = "main",
  disabled = false,
}) => {
  const { data, isLoading, error } = usePromptSuggestions({
    conversation,
    thread,
    enabled: conversation.history.length > 0,
    isStreaming: disabled,
  });
  const { onReply } = useReplyMessage(conversation);

  // Hide suggestions when streaming/disabled
  if (disabled) {
    return null;
  }

  const handleSuggestionClick = (suggestion: string) => {
    if (disabled) return;
    onReply(suggestion, thread);
  };

  const suggestions = data;

  if (isLoading) {
    return (
      <div className={cn("flex justify-start items-start gap-6 max-md:px-4", className)}>
        <div className="shrink-0 w-[39px] h-[39px] grid place-items-center">
          <Loader2 className="animate-spin text-royal" />
        </div>
        <div className="px-4 py-3 rounded-md bg-neutral-600 text-neutral-200">
          <span className="animate-pulse">Loading suggestions...</span>
        </div>
      </div>
    );
  }

  if (error) {
    console.error("PromptSuggestions error:", error);
    return null;
  }

  if (!suggestions || suggestions.length === 0) {
    return null;
  }

  return (
    <div className={cn("flex justify-start items-start gap-6 max-md:px-4", className)}>
      <div className="shrink-0 w-[39px] h-[39px] grid place-items-center">
        <SparklesCheckedIcon className="text-royal" />
      </div>

      <Card
        className="flex-1 max-w-[70%] sm:max-w-[75%]"
        label="Suggested Questions"
        icon={<HelpCircle className="w-4 h-4" />}
        contentClassName="gap-2"
      >
        {suggestions.slice(0, 4).map((suggestion, index) => (
          <button
            key={index}
            onClick={() => handleSuggestionClick(suggestion)}
            disabled={disabled}
            className={cn(
              "flex items-center justify-between gap-3 px-4 py-3",
              "bg-transparent hover:bg-royal/5 border border-royal/20 rounded-lg",
              "text-left text-royal-50 text-p transition-colors",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              "group"
            )}
          >
            <span className="flex-1 line-clamp-2 text-royal-50">{suggestion}</span>
            <ChevronRight className="w-4 h-4 shrink-0 text-royal/60 group-hover:text-royal transition-colors" />
          </button>
        ))}
      </Card>
    </div>
  );
};

export default PromptSuggestions;
