import { twMerge } from "tailwind-merge";

import ConversationEntries from "./ConversationEntries";
import ConversationPrompt from "./ConversationPrompt";
import useSchema from "../../../../hooks/useSchema";
import ConversationInitialState from "./ConversationInitialState";
import { useParams } from "react-router";
import { useConversationQuery } from "../../../../queries/conversation";

export const Assistant: React.FC = () => {
  useSchema();
  const params = useParams();
  const conversationId = params.conversationId as string;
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
        className={twMerge(
          "min-w-0 flex-1 overflow-y-auto custom-scrollbar",
          conversation.history.length < 2 && "hidden"
        )}
        conversation={conversation}
      />

      <div className="p-4 pt-0">
        <ConversationPrompt conversation={conversation} />
      </div>
    </div>
  );
};
