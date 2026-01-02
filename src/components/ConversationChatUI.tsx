import { useCallback } from "react";

import ErrorBoundary from "@/components/ErrorBoundary";
import { cn } from "@/lib/utils";
import { Conversation } from "@/models/Conversation";
import ConversationEntries from "@/pages/authenticated/conversation/assistant/ConversationEntries";
import ConversationPrompt from "@/pages/authenticated/conversation/assistant/ConversationPrompt";

interface ConversationChatUIProps {
  className?: string;
  entriesClassName?: string;
  promptClassName?: string;
  conversation: Conversation;
  thread?: string;
  actionId?: string;
  hideEntries?: boolean;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

/**
 * Reusable chat UI component that renders conversation entries and prompt.
 * Works for both main conversation and thread-specific chats.
 * Includes error boundary protection for graceful error handling.
 */
const ConversationChatUI: React.FC<ConversationChatUIProps> = ({
  className,
  entriesClassName,
  conversation,
  thread = "main",
  actionId,
  hideEntries = false,
  onError,
}) => {
  const handleError = useCallback(
    (error: Error, errorInfo: React.ErrorInfo) => {
      console.error("Error in ConversationChatUI:", {
        error,
        errorInfo,
        actionId,
        thread,
      });

      // Call custom error handler if provided
      if (onError) {
        onError(error, errorInfo);
      }
    },
    [actionId, thread, onError]
  );

  return (
    <ErrorBoundary inline onError={handleError}>
      <div className={cn("flex flex-col", className)}>
        <ConversationEntries
          className={cn(
            "flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar",
            entriesClassName,
            { hidden: hideEntries }
          )}
          conversation={conversation}
          thread={thread}
        />
        <ConversationPrompt conversation={conversation} thread={thread} />
      </div>
    </ErrorBoundary>
  );
};

ConversationChatUI.displayName = "ConversationChatUI";

export default ConversationChatUI;
