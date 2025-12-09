import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import ConversationActionModal from "@/components/ConversationActionModal";
import ConversationChatUI from "@/components/ConversationChatUI";
import { useConversationUIStore } from "@/contexts/Conversation";
import {
  ConversationActionProvider,
  useConversationAction,
} from "@/contexts/ConversationAction";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useSchema from "@/hooks/useSchema";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { ActionDelta } from "@/models/HistoryItem/Common";
import { getConversationQueryKey } from "@/queries/conversation";

import ConversationInitialState from "./ConversationInitialState";

const AssistantContent: React.FC = () => {
  useSchema();
  const queryClient = useQueryClient();
  const { data: conversation } = useCurrentConversation();
  const { streamedMessage } = useConversationUIStore();
  const { selectedAction, modalOpen, setModalOpen } = useConversationAction();

  if (!conversation) {
    return null;
  }

  const showInitialState =
    conversation.history.length < 2 && !streamedMessage.loading;

  const handleApply = async (actionId: string, delta: ActionDelta) => {
    if (!conversation || !selectedAction) return;

    const hasChanges = (
      value: ActionDelta["additions"] | ActionDelta["removals"]
    ) => {
      if (!value) return false;
      return Array.isArray(value)
        ? value.length > 0
        : Object.keys(value).length > 0;
    };

    const hasAnyChanges =
      hasChanges(delta.additions) || hasChanges(delta.removals);

    try {
      await API.applyConversationAction(conversation._id, {
        thread: selectedAction.thread,
        action_id: actionId,
        ...(hasAnyChanges && { delta }),
      });

      const updatedConversation = await API.loadConversation(conversation._id);
      queryClient.setQueryData(
        getConversationQueryKey(conversation._id),
        () => updatedConversation
      );

      queryClient.invalidateQueries({
        queryKey: ["audienceSize", conversation._id],
      });

      toast.success("Action applied successfully");
      setModalOpen(false);
    } catch {
      toast.error("Failed to apply action. Please try again.");
    }
  };

  return (
    <>
      <div className="flex flex-col flex-1 h-full">
        {showInitialState && (
          <ConversationInitialState conversation={conversation} />
        )}

        <ConversationChatUI
          className={cn("pl-4 pb-2", !showInitialState && "h-full")}
          conversation={conversation}
          thread="main"
          hideEntries={showInitialState}
        />
      </div>
      {selectedAction && (
        <ConversationActionModal
          action={selectedAction}
          open={modalOpen}
          onOpenChange={setModalOpen}
          onApply={handleApply}
        />
      )}
    </>
  );
};

export const Assistant: React.FC = () => {
  return (
    <ConversationActionProvider>
      <AssistantContent />
    </ConversationActionProvider>
  );
};
