import { useQueryClient } from "@tanstack/react-query";
import { Repeat } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import ConversationActionModal from "@/components/ConversationActionModal";
import IconButton from "@/components/IconButton";
import { useConversationUIStore } from "@/contexts/Conversation";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { getInitials } from "@/lib/getInitials";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { Conversation } from "@/models/Conversation";
import {
  CommonHistoryItem,
  ActionDefinition,
  ActionDelta,
} from "@/models/HistoryItem/Common";
import { getConversationQueryKey } from "@/queries/conversation";
import { useUserStore } from "@/stores/use-user-store";

import MessageActions from "../MessageActions";
import ConversationActionButton from "./ConversationActionButton";

const TextAtom = ({
  content,
  role,
  feedback,
  historyIndex,
  failed,
  actions,
}: Partial<CommonHistoryItem>) => {
  // MARK: resources
  const queryClient = useQueryClient();
  const { data: conversation } = useCurrentConversation();

  // MARK: stores
  const { name, currentOrganization } = useUserStore();
  const { updateStreamedMessage, resetStreamedMessage } =
    useConversationUIStore();
  const feedbackDisabled = currentOrganization?.name !== "Predactiv";

  // MARK: state
  const [selectedAction, setSelectedAction] = useState<ActionDefinition | null>(
    null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [isLoadingAction, setIsLoadingAction] = useState(false);

  if (!content) return null;

  // MARK: handlers
  const handleActionClick = async (action: ActionDefinition) => {
    if (!conversation) return;

    setSelectedAction(action);
    setIsLoadingAction(true);

    // Show streaming message while generating suggestions
    updateStreamedMessage({
      message: "Generating suggestions",
      status: "success",
    });

    try {
      // Initialize the thread and wait for suggestions
      await API.replyConversation(
        conversation._id,
        {
          thread: action.thread,
        },
        {
          onData: updateStreamedMessage,
          onEnd: async (updatedConversation: Conversation) => {
            // Update conversation in cache
            queryClient.setQueryData(
              getConversationQueryKey(conversation._id),
              () => updatedConversation
            );

            // Reset streaming message and loading state
            resetStreamedMessage();
            setIsLoadingAction(false);

            setModalOpen(true);
          },
        }
      );
    } catch (error) {
      console.warn("Failed to initialize thread:", error);
      toast.error("Failed to generate suggestions. Please try again.");
      resetStreamedMessage();
      setIsLoadingAction(false);
    }
  };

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

      toast.success("Action applied successfully");
      setModalOpen(false);
    } catch {
      toast.error("Failed to apply action. Please try again.");
    }
  };

  if (role === "assistant") {
    return (
      <div
        className={cn("flex justify-start items-start gap-6 max-md:px-4", {
          "mr-[40px]": feedbackDisabled === false,
        })}
      >
        <svg
          width="39"
          height="39"
          viewBox="0 0 39 39"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle
            cx="19.5"
            cy="19.5"
            r="18.75"
            fill="#590094"
            stroke="#590094"
            strokeWidth="1.5"
          />
          <path
            d="M24.6493 10.5583L20.9215 25.9182H23.0322C25.015 25.9182 26.7418 24.5454 27.2158 22.5923L31 7H29.1254C27.0039 7 25.1564 8.46867 24.6493 10.5583ZM22.5012 16.5981C22.9353 14.8095 21.6006 13.0818 19.7847 13.0818H17.7085L15.486 22.2396C15.0319 24.1108 16.4282 25.9182 18.3278 25.9182H20.2392L22.5012 16.5981ZM8.87463 32H7L10.7842 16.4077C11.2582 14.4546 12.985 13.0818 14.9678 13.0818H17.0784L13.3507 28.4417C12.8436 30.5313 10.996 32 8.87463 32Z"
            fill="white"
          />
        </svg>

        <div className="bg-neutral-600 text-neutral-100 p-4 rounded-2xl relative max-w-[70%] sm:max-w-[75%] border border-neutral-400">
          <svg
            width="13"
            height="24"
            viewBox="0 0 13 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute top-[11px] right-full translate-x-[1.5px]"
          >
            <g clipPath="url(#clip0_635_23)">
              <path
                d="M3.47766 14.7029C2.07581 13.1736 2.07581 10.8264 3.47766 9.2971L11.4447 0.60577C11.7474 0.275556 12.381 0.304808 12.2033 0.716027V0.716027C12.1206 0.907589 12 1.11723 12 1.32591V22.6741C12 22.8828 12.1206 23.0924 12.2033 23.284V23.284C12.381 23.6952 11.7474 23.7244 11.4447 23.3942L3.47766 14.7029Z"
                fill="#F6F6FF"
              />
              <path
                d="M12 0L3.47766 9.2971C2.07581 10.8264 2.07581 13.1736 3.47766 14.7029L12 24"
                stroke="#CCCCDD"
              />
            </g>
            <defs>
              <clipPath id="clip0_635_23">
                <rect width="13" height="24" fill="white" />
              </clipPath>
            </defs>
          </svg>

          <p className="text-p leading-5">{content}</p>
          {actions && actions.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {actions.map((action) => (
                <ConversationActionButton
                  key={action.actionId}
                  action={action}
                  onActionClick={handleActionClick}
                  loading={isLoadingAction}
                />
              ))}
            </div>
          )}
          {feedbackDisabled === false && (
            <MessageActions
              className="bg-neutral-600 border border-neutral-400 rounded-lg absolute top-0 left-full translate-x-2 max-md:flex-col"
              feedback={feedback}
              historyIndex={historyIndex as string}
            />
          )}
        </div>
        {selectedAction && (
          <ConversationActionModal
            action={selectedAction}
            open={modalOpen}
            onOpenChange={setModalOpen}
            onApply={handleApply}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex justify-start items-start gap-6 max-md:px-4">
      <div className="flex-col items-center gap-1 flex">
        <div className="mt-1 w-[39px] h-[39px] p-1 border-2 border-neutral-100 rounded-full grid place-items-center uppercase text-xs">
          {getInitials(name || "")}
        </div>
        <span className="text-mini sb">YOU</span>
      </div>

      <div
        className={twMerge(
          "bg-white p-4 rounded-2xl relative max-w-[70%] sm:max-w-[75%] border border-neutral-400",
          failed && "bg-red-200 text-neutral-50 border-red-800"
        )}
      >
        <svg
          width="13"
          height="24"
          viewBox="0 0 13 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute top-[11px] right-full translate-x-[1.5px]"
        >
          <g clipPath="url(#clip0_635_23)">
            <path
              d="M3.47766 14.7029C2.07581 13.1736 2.07581 10.8264 3.47766 9.2971L11.4447 0.60577C11.7474 0.275556 12.381 0.304808 12.2033 0.716027V0.716027C12.1206 0.907589 12 1.11723 12 1.32591V22.6741C12 22.8828 12.1206 23.0924 12.2033 23.284V23.284C12.381 23.6952 11.7474 23.7244 11.4447 23.3942L3.47766 14.7029Z"
              fill={failed ? "#fecaca" : "white"}
            />
            <path
              d="M12 0L3.47766 9.2971C2.07581 10.8264 2.07581 13.1736 3.47766 14.7029L12 24"
              stroke={failed ? "#991b1b" : "#ccccdd"}
            />
          </g>
          <defs>
            <clipPath id="clip0_635_23">
              <rect width="13" height="24" fill="white" />
            </clipPath>
          </defs>
        </svg>
        <p className="text-p leading-5">{content}</p>
      </div>
      {failed && (
        <IconButton className="relative right-4">
          <Repeat size={24} />
        </IconButton>
      )}
      {selectedAction && (
        <ConversationActionModal
          action={selectedAction}
          open={modalOpen}
          onOpenChange={setModalOpen}
          onApply={handleApply}
        />
      )}
    </div>
  );
};

export default TextAtom;
