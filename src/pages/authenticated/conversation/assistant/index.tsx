import { useParams } from "react-router";

import useSchema from "@/hooks/useSchema";
import { cn } from "@/lib/utils";
import { useConversationQuery } from "@/queries/conversation";

import ConversationEntries from "./ConversationEntries";
import ConversationInitialState from "./ConversationInitialState";
import ConversationPrompt from "./ConversationPrompt";

export const Assistant: React.FC = () => {
  useSchema();
  const params = useParams();
  const conversationId = params.id as string;
  const { data: conversation } = useConversationQuery(conversationId);

  if (!conversation) {
    return null;
  }

  return (
    <div className="flex flex-col flex-1 h-full">
      {conversation!.history.length < 2 && (
        <ConversationInitialState conversation={conversation} />
      )}

      <ConversationEntries
        className={cn(
          "min-w-0 flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar",
          { hidden: conversation.history.length < 2 }
        )}
        conversation={conversation}
      />

      <div className="p-4 pt-0">
        <ConversationPrompt conversation={conversation} />
      </div>
    </div>
  );
};
