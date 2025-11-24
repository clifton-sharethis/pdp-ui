import ConversationChatUI from "@/components/ConversationChatUI";
import { useConversationUIStore } from "@/contexts/Conversation";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useSchema from "@/hooks/useSchema";

import ConversationInitialState from "./ConversationInitialState";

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

      <ConversationChatUI
        conversation={conversation}
        thread="main"
        entriesClassName="min-w-0"
        hideEntries={showInitialState}
      />
    </div>
  );
};
