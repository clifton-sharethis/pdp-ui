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

// TODO: Remove FORCE_SHOW_SUGGESTIONS after design evaluation
const FORCE_SHOW_SUGGESTIONS = true;
const MOCK_SUGGESTIONS = [
  "What are the key trends in this data?",
  "Can you break down the metrics by region?",
  "How does this compare to last quarter's performance?",
  "What factors are driving these results?",
];

const PromptSuggestions: React.FC<PromptSuggestionsProps> = ({
  className,
  conversation,
  thread = "main",
  disabled = false,
}) => {
  const { data, isLoading, error } = usePromptSuggestions({
    conversation,
    enabled: conversation.history.length > 0,
  });
  const { onReply } = useReplyMessage(conversation);

  const handleSuggestionClick = (suggestion: string) => {
    if (disabled) return;
    onReply(suggestion, thread);
  };

  // Force show mock suggestions for design evaluation
  const suggestions = FORCE_SHOW_SUGGESTIONS
    ? MOCK_SUGGESTIONS
    : data?.suggestions;

  if (isLoading && !FORCE_SHOW_SUGGESTIONS) {
    return (
      <div className={cn("px-2 py-3", className)}>
        <div className="flex items-center gap-2 text-royal">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-small">Loading suggestions...</span>
        </div>
      </div>
    );
  }

  if (error && !FORCE_SHOW_SUGGESTIONS) {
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
              "text-left text-royal text-p transition-colors",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              "group"
            )}
          >
            <span className="flex-1 line-clamp-2">{suggestion}</span>
            <ChevronRight className="w-4 h-4 shrink-0 text-royal/60 group-hover:text-royal transition-colors" />
          </button>
        ))}
      </Card>
    </div>
  );
};

export default PromptSuggestions;
