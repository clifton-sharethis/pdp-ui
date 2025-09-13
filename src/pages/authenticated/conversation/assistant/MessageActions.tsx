import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import classNames from "classnames";
import isEqual from "lodash.isequal";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import IconButton from "@/components/IconButton";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { HistoryItem } from "@/models/HistoryItem";
import { getConversationQueryKey } from "@/queries/conversation";

import ResponseFeedbackModal, {
  ResponseFeedbackSubmission,
} from "./ResponseFeedbackModal";

interface MessageActionsProps {
  className?: string;
  feedback: HistoryItem["feedback"];
  historyIndex: string;
}

const MessageActions: React.FC<MessageActionsProps> = ({
  className,
  feedback,
  historyIndex,
}) => {
  const queryClient = useQueryClient();
  const { data: conversation } = useCurrentConversation();
  const conversationId = conversation?._id;
  const { data: trainingData } = useQuery({
    queryKey: ["conversationTrainingData", conversationId, historyIndex],
    queryFn: () => {
      if (!conversationId) throw new Error("No conversation ID");
      return API.getTrainingData({
        conversationId,
        historyIndex,
      });
    },
    enabled: !!conversationId,
  });

  const conversationMutation = useMutation({
    mutationFn: (newConversation: Conversation) => {
      if (!conversationId) throw new Error("No conversation ID");
      return API.updateConversation(conversationId, newConversation);
    },
    mutationKey: ["conversation", conversationId],
    onMutate: (newConversation: Conversation) => {
      if (!conversationId)
        return { previousConversation: undefined, newConversation };

      const previousConversation = queryClient.getQueryData<Conversation>(
        getConversationQueryKey(conversationId)
      );
      queryClient.setQueryData(
        getConversationQueryKey(conversationId),
        newConversation
      );
      return { previousConversation, newConversation };
    },
    onError: (_err, _variables, context) => {
      toast.error(
        "Failed to give feedback, please try again or contact support."
      );

      if (!conversationId) return;

      if (context) {
        queryClient.setQueryData(
          getConversationQueryKey(conversationId),
          context.previousConversation
        );
      } else {
        queryClient.invalidateQueries({
          queryKey: getConversationQueryKey(conversationId),
        });
      }
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [markedAsNegative, setMarkedAsNegative] = useState<any>();

  const feedbackDisabled = feedback !== undefined;

  const handleFeedback = async (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    payload: any,
    feedback: string,
    reason?: string
  ) => {
    API.postConversationTrainingData({
      data: payload,
      feedback,
      reason,
    });
    const newConversation = { ...conversation } as Conversation;

    if (historyIndex !== undefined) {
      conversationMutation.mutate({
        ...newConversation,
        history: newConversation.history.map((item) => {
          if (historyIndex === item.historyIndex) {
            return { ...item, feedback };
          }
          return item;
        }),
      });
    }
  };

  const handleFeedbackSubmission = (data: ResponseFeedbackSubmission) => {
    const { reason: dataReason, ...dataWithoutReason } = data;
    const { ...markedAsNegativeWithoutReason } = markedAsNegative;
    const corrected = !isEqual(
      dataWithoutReason,
      markedAsNegativeWithoutReason
    );
    handleFeedback(data, corrected ? "corrected" : "negative", dataReason);
    setMarkedAsNegative(undefined);
  };

  if (!trainingData) return null;

  return (
    <>
      <div className={classNames("flex items-center", className)}>
        <IconButton
          disabled={feedbackDisabled}
          tooltip="Like"
          onClick={() => handleFeedback(trainingData?.data, "positive")}
        >
          <ThumbsUp
            fill={feedback === "positive" ? "#A4A4B8" : "transparent"}
            size={20}
          />
        </IconButton>
        <IconButton
          disabled={feedbackDisabled}
          tooltip="Dislike"
          onClick={() => setMarkedAsNegative(trainingData?.data)}
        >
          <ThumbsDown
            fill={
              ["negative", "corrected"].includes(feedback || "")
                ? "#A4A4B8"
                : "transparent"
            }
            size={20}
          />
        </IconButton>
      </div>
      <ResponseFeedbackModal
        open={!!markedAsNegative}
        conversationTrainingData={trainingData?.data}
        onOpenChange={(open) => !open && setMarkedAsNegative(undefined)}
        onSubmit={handleFeedbackSubmission}
      />
    </>
  );
};

export default MessageActions;
