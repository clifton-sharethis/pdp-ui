import ErrorBoundary from "@/components/ErrorBoundary";
import { useConversationUIStore } from "@/contexts/Conversation";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useSchema from "@/hooks/useSchema";
import { cn } from "@/lib/utils";

import ConversationEntries from "./ConversationEntries";
import ConversationInitialState from "./ConversationInitialState";
import ConversationPrompt from "./ConversationPrompt";

export const Assistant: React.FC = () => {
  useSchema();
  const { data: conversation } = useCurrentConversation();
  const { streamedMessage } = useConversationUIStore();

  if (!conversation) {
    return null;
  }

  const showInitialState =
    conversation.history.length < 2 && !streamedMessage.loading;

  return (
    <div className="flex flex-col flex-1 h-full">
      {showInitialState && (
        <ConversationInitialState conversation={conversation} />
      )}

      <ErrorBoundary
        onError={(error, errorInfo) => {
          console.error("Error in conversation entries:", {
            error,
            errorInfo,
            conversationId: conversation._id,
          });
        }}
      >
        <ConversationEntries
          className={cn(
            "min-w-0 flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar",
            { hidden: showInitialState }
          )}
          conversation={conversation}
        />

        <div className="p-4 pt-0">
          <ConversationPrompt conversation={conversation} />
        </div>
      </ErrorBoundary>
    </div>
  );
};
