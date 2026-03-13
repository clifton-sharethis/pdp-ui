import { useQueryClient } from "@tanstack/react-query";
import { Repeat } from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import IconButton from "@/components/IconButton";
import { useConversationUIStore } from "@/contexts/Conversation";
import { useConversationAction } from "@/contexts/ConversationAction";
import { useConversationRoute } from "@/hooks/useConversationRoute";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { useRefreshConversation } from "@/hooks/useRefreshConversation";
import { snakeCaseToCamelCase } from "@/lib/caseUtils";
import { getInitials } from "@/lib/getInitials";
import { areKeywordsEqual } from "@/lib/keywordUtils";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { Conversation } from "@/models/Conversation";
import {
  CommonHistoryItem,
  ActionDefinition,
  Suggestion,
} from "@/models/HistoryItem/Common";
import { useLookalikeModelModalStore } from "@/stores/use-lookalike-model-modal-store";
import { usePurchaseBasedDataModalStore } from "@/stores/use-purchase-based-data-modal-store";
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
  const navigate = useNavigate();
  const { data: conversation } = useCurrentConversation();
  const { getQueryKey } = useConversationRoute();
  const refreshConversation = useRefreshConversation();

  // MARK: stores
  const { name, currentOrganization } = useUserStore();
  const { updateStreamedMessage, resetStreamedMessage } =
    useConversationUIStore();
  const {
    setSelectedAction,
    setModalOpen,
    setAutoscaleModalOpen,
    setLoadingActionId,
    setApplyingActionId,
    loadingActionId,
    applyingActionId,
    modalOpen,
    autoscaleModalOpen,
    setLastKeywordsForThread,
    getLastKeywordsForThread,
  } = useConversationAction();
  const feedbackDisabled = currentOrganization?.name !== "Predactiv";
  const requestOpenLookalikeModelModal = useLookalikeModelModalStore(
    (s) => s.requestOpen
  );
  const requestOpenPurchaseBasedDataModal = usePurchaseBasedDataModalStore(
    (s) => s.requestOpen
  );

  if (!content) return null;

  // MARK: handlers
  const handleActionClick = async (action: ActionDefinition) => {
    if (!conversation) return;

    if (action.name === "show_insights") {
      navigate("../custom-insights");
      return;
    }

    if (action.name === "deliver_audience") {
      navigate("../audience-delivery");
      return;
    }

    if (action.name === "autoscale_audience") {
      setAutoscaleModalOpen(true);
      return;
    }

    if (action.name === "apply_model") {
      requestOpenLookalikeModelModal();
      return;
    }

    if (action.name === "apply_affinity_purchase_data") {
      requestOpenPurchaseBasedDataModal();
      return;
    }

    setSelectedAction(action);
    setLoadingActionId(action.actionId);

    // Check if keywords have changed since last chat/reply call for this thread
    const currentKeywords = conversation.audience.keywords || [];
    const lastKeywords = getLastKeywordsForThread(action.thread);
    const keywordsChanged = !areKeywordsEqual(currentKeywords, lastKeywords);

    if (hasSuggestionsForThread(conversation, action) && !keywordsChanged) {
      // Suggestions already exist and keywords haven't changed, just open the modal
      setLoadingActionId(null);
      setModalOpen(true);
      return;
    }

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
          onData: (data) => {
            if (data.status === "error") {
              toast.error(data.message);
            }
            updateStreamedMessage(data);
          },
          onEnd: async (updatedConversation: Conversation) => {
            // Update conversation in cache
            queryClient.setQueryData(
              getQueryKey(conversation._id),
              () => updatedConversation
            );

            // Store the keywords used for this chat/reply call
            setLastKeywordsForThread(action.thread, currentKeywords);

            // Reset streaming message and loading state
            resetStreamedMessage();
            setLoadingActionId(null);

            setModalOpen(true);
          },
        }
      );
    } catch (error) {
      console.warn("Failed to initialize thread:", error);
      toast.error("Failed to generate suggestions. Please try again.");
      resetStreamedMessage();
      setLoadingActionId(null);
    }
  };

  const handleApplyClick = async (action: ActionDefinition) => {
    if (!conversation) return;

    setApplyingActionId(action.actionId);

    try {
      await API.applyConversationAction(conversation._id, {
        thread: action.thread,
        action_id: action.actionId,
        auto_apply: true,
      });

      await refreshConversation(conversation._id);

      toast.success("Action applied successfully");
    } catch {
      toast.error("Failed to apply action. Please try again.");
    } finally {
      setApplyingActionId(null);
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
                  onApplyClick={handleApplyClick}
                  loading={loadingActionId === action.actionId}
                  applyLoading={applyingActionId === action.actionId}
                  disabled={
                    modalOpen ||
                    autoscaleModalOpen ||
                    loadingActionId !== null ||
                    applyingActionId !== null
                  }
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
      </div>
    );
  }

  return (
    <div className="flex justify-start items-start gap-6 max-md:px-4">
      <div className="flex-col items-center flex">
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
    </div>
  );
};

const hasSuggestionsForThread = (
  conversation: Conversation,
  action: ActionDefinition
) => {
  // Convert thread name to camelCase to match the key in conversation.suggestions
  const threadKey = snakeCaseToCamelCase(action.thread);
  const threadSuggestions = conversation.suggestions?.[threadKey];
  return (
    !!threadSuggestions &&
    (hasEntries(threadSuggestions.additions) ||
      hasEntries(threadSuggestions.removals))
  );
};

const hasEntries = (value: Suggestion | undefined) => {
  if (!value) return false;

  // Handle arrays (KeywordsSuggestion or TaxonomyAudiencesSuggestion)
  if (Array.isArray(value)) return value.length > 0;

  // Handle objects (FiltersSuggestion - Record<string, string[] | CustomAttributeFilter[]>)
  if (typeof value === "object") {
    return Object.keys(value).length > 0;
  }

  return false;
};

export default TextAtom;
