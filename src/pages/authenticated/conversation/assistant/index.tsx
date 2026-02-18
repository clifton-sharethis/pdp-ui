import { useQueryClient } from "@tanstack/react-query";
import { useOutletContext } from "react-router";
import { toast } from "sonner";

import AutoscaleTopicsModal from "@/pages/authenticated/signals/AutoscaleTopicsModal";
import ConversationActionModal from "@/components/ConversationActionModal";
import ConversationChatUI from "@/components/ConversationChatUI";
import { useConversationUIStore } from "@/contexts/Conversation";
import {
  ConversationActionProvider,
  useConversationAction,
} from "@/contexts/ConversationAction";
import { useConversationRoute } from "@/hooks/useConversationRoute";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useSchema from "@/hooks/useSchema";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { ActionDelta } from "@/models/HistoryItem/Common";
import { ConversationOutletContext } from "@/pages/authenticated/conversation/layout";
import AudienceDefinition from "@/pages/authenticated/conversation/layout/AudienceDefinition";

import ConversationInitialState from "./ConversationInitialState";

const AssistantContent: React.FC = () => {
  useSchema();
  const queryClient = useQueryClient();
  const { data: conversation } = useCurrentConversation();
  const { getQueryKey, loadConversation } = useConversationRoute();
  const { streamedMessage } = useConversationUIStore();
  const { selectedAction, modalOpen, setModalOpen, autoscaleModalOpen, setAutoscaleModalOpen } = useConversationAction();
  const { onUpdateAudience } = useOutletContext<ConversationOutletContext>();

  if (!conversation) {
    return null;
  }

  const showInitialState =
    conversation.history.length < 2 && !streamedMessage.loading;

  const handleApply = async (
    actionId: string,
    delta?: ActionDelta,
    sourceConversationId?: string,
    dataSourceId?: string
  ) => {
    if (!conversation || !selectedAction) return;

    try {
      await API.applyConversationAction(conversation._id, {
        thread: selectedAction.thread,
        action_id: actionId,
        ...(delta && { delta }),
        ...(sourceConversationId && { source_conversation_id: sourceConversationId }),
        ...(dataSourceId && { data_source_id: dataSourceId }),
      });

      const updatedConversation = await loadConversation(conversation._id);
      queryClient.setQueryData(
        getQueryKey(conversation._id),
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
      <div className="flex flex-row flex-1 h-full">
        <div className="flex-0 w-80 lg:w-[36rem] h-full max-md:hidden">
          <AudienceDefinition
            conversation={conversation}
            onUpdateAudience={onUpdateAudience}
          />
        </div>
        <div className="flex flex-col flex-1 h-full min-w-0">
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
      </div>
      {selectedAction && (
        <ConversationActionModal
          action={selectedAction}
          open={modalOpen}
          onOpenChange={setModalOpen}
          onApply={handleApply}
        />
      )}
      <AutoscaleTopicsModal
        open={autoscaleModalOpen}
        onOpenChange={setAutoscaleModalOpen}
        conversation={conversation}
        onApply={async (topics) => {
          try {
            await API.applyConversationAction(conversation._id, {
              thread: "keywords",
              delta: { additions: topics },
            });

            const updatedConversation = await loadConversation(conversation._id);
            queryClient.setQueryData(
              getQueryKey(conversation._id),
              () => updatedConversation
            );

            queryClient.invalidateQueries({
              queryKey: ["audienceSize", conversation._id],
            });

            toast.success("Autoscale topics applied successfully");
          } catch {
            toast.error("Failed to apply autoscale topics. Please try again.");
          }
          setAutoscaleModalOpen(false);
        }}
      />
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
