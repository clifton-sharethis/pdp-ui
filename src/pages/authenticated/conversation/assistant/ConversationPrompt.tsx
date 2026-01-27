import { useQueryClient } from "@tanstack/react-query";
import { Loader2, SendHorizontal, Upload } from "lucide-react";
import {
  Fragment,
  ChangeEvent,
  KeyboardEventHandler,
  useRef,
  useState,
  useEffect,
} from "react";
import { useLocation, useParams } from "react-router";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import AnimatedPlaceholder from "@/components/AnimatedPlaceholder";
import DynamicInput from "@/components/DynamicInput";
import IconButton from "@/components/IconButton";
import UploadModal from "@/components/UploadModal";
import { useConversationUIStore } from "@/contexts/Conversation";
import useRecentConversations from "@/hooks/useRecentConversations";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { CommonHistoryItem } from "@/models/HistoryItem/Common";
import {
  getConversationQueryKey,
  getTaxonomyConversationQueryKey,
} from "@/queries/conversation";

interface ConversationPrompt {
  className?: string;
  conversation: Conversation;
  thread?: string;
}

const placeholders = [
  "Popularity of energy drinks in United States",
  "Interests of people engaging in gardening in United States",
  "Top domains associated with coffee shops in United States",
  "Top brands associated with music in United States",
];

export function useReplyMessage(conversation: Conversation) {
  const { updateStreamedMessage, resetStreamedMessage } =
    useConversationUIStore();
  const { updateConversationName } = useRecentConversations();
  const queryClient = useQueryClient();
  const params = useParams();
  const pathname = useLocation().pathname;

  const taxonomyId = params.id as string;
  const audienceId = params.audienceId as string;
  const isTaxonomyRoute = pathname.includes("/taxonomy-management/");

  const handleReply = async (content: string, thread: string = "main") => {
    if (!conversation) return;

    // Set streaming state FIRST (before history changes)
    // This prevents suggestions from reloading prematurely
    updateStreamedMessage(
      {
        message: "Sending message",
        status: "success",
      },
      thread
    );

    const newUserHistoryItem: CommonHistoryItem = {
      content,
      role: "user",
      historyIndex: `${conversation.history.length}`,
      thread,
      delta: {},
    };

    const optimisticUpdatedConversation = {
      ...conversation,
      history: [...conversation.history, newUserHistoryItem],
    };

    const queryKey = isTaxonomyRoute
      ? getTaxonomyConversationQueryKey(taxonomyId, audienceId)
      : getConversationQueryKey(conversation._id);

    queryClient.setQueryData(queryKey, () => {
      return optimisticUpdatedConversation;
    });

    try {
      await API.replyConversation(
        conversation._id,
        { content, thread },
        {
          onData: (data) => {
            if (data.status === "error") {
              toast.error(data.message);
            }
            updateStreamedMessage(data, thread);
          },
          onEnd: async () => {
            try {
              const newConversation = isTaxonomyRoute
                ? await API.getConversationFromTaxonomyNode(
                    taxonomyId,
                    audienceId
                  )
                : await API.loadConversation(conversation._id);

              const queryKey = isTaxonomyRoute
                ? getTaxonomyConversationQueryKey(taxonomyId, audienceId)
                : getConversationQueryKey(conversation._id);

              queryClient.setQueryData(queryKey, () => {
                return newConversation;
              });
              updateConversationName(conversation._id, newConversation.name);
            } finally {
              resetStreamedMessage();
            }
          },
        }
      );
    } catch {
      toast.error(
        "There was an error sending your message, pelase try again later"
      );
      queryClient.setQueryData(queryKey, () => {
        const updatedHistory = [...optimisticUpdatedConversation.history];
        const lastIndex = updatedHistory.length - 1;
        updatedHistory[lastIndex] = {
          ...updatedHistory[lastIndex],
          failed: true,
        };
        return {
          ...optimisticUpdatedConversation,
          history: updatedHistory,
        };
      });
      resetStreamedMessage();
    }
  };

  const handleRetry = (content: string) => {
    resetStreamedMessage();

    const optimisticUpdatedConversation = {
      ...conversation!,
      history: conversation!.history.filter(
        (item) => !item.failed && item.role === "user"
      ),
    };

    const queryKey = isTaxonomyRoute
      ? getTaxonomyConversationQueryKey(taxonomyId, audienceId)
      : getConversationQueryKey(conversation._id);

    queryClient.setQueryData(queryKey, () => {
      return optimisticUpdatedConversation;
    });

    handleReply(content);
  };

  return { onReply: handleReply, onRetry: handleRetry };
}

const ConversationPrompt: React.FC<ConversationPrompt> = ({
  className,
  conversation,
  thread = "main",
}) => {
  const promptInput = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState<string>("");
  const { streamedMessage } = useConversationUIStore();
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const { onReply } = useReplyMessage(conversation!);

  const handleSubmitReply = async () => {
    if (!prompt.trim()) return;
    onReply(prompt, thread);
    setPrompt("");
  };

  const handleOpenUploadModal = () => {
    setUploadModalOpen(true);
  };

  const handleKeyDown: KeyboardEventHandler = (e) => {
    if (!e.shiftKey && e.key === "Enter") {
      e.preventDefault();
      if (prompt.trim()) {
        handleSubmitReply();
      }
    }
  };

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => setPrompt(`${event.target.value}`);

  const handleSelectFile = async (file: File) => {
    setUploadModalOpen(false);

    const text = await file.text();
    onReply(text);
  };

  useEffect(() => {
    if (promptInput.current) {
      promptInput.current.focus();
    }
  }, []);

  return (
    <Fragment>
      <div
        className={twMerge(
          "relative pl-4 md:pl-6 rounded-[24px] lg:rounded-[32px] border-2 border-neutral-200 bg-white  flex items-center mx-2 mb-2",
          className
        )}
      >
        {conversation.history.length < 2 && (
          <AnimatedPlaceholder placeholders={placeholders} value={prompt} />
        )}
        <DynamicInput
          ref={promptInput}
          name="prompt"
          className="text-h5 flex-1 outline-none text-neutral-200 placeholder:text-neutral-300 bg-transparent py-2 lg:py-4"
          maxRows={6}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          value={prompt}
          onChange={handleChange}
          placeholder={
            conversation.history.length < 2 ? "" : "Type your message here"
          }
        />
        <div className="pl-2 pr-4">
          {!streamedMessage.loading ? (
            <div className="flex items-center gap-2">
              {!prompt && (
                <IconButton
                  tooltip="Upload file"
                  onClick={handleOpenUploadModal}
                  disabled={streamedMessage.loading}
                >
                  <Upload />
                </IconButton>
              )}
              <IconButton
                tooltip="Send message"
                disabled={!prompt.trim() || streamedMessage.loading}
                onClick={handleSubmitReply}
              >
                <SendHorizontal />
              </IconButton>
            </div>
          ) : (
            <div className="flex items-center gap-1 absolute top-1/2 right-0 -translate-y-1/2">
              <Loader2 className="animate-spin text-royal" />
            </div>
          )}
        </div>
      </div>
      {conversation!.history.length < 2 && (
        <p className="self-start text-neutral-200 text-small ml-4 mt-2">
          {`E.g., Learn about Marvel movies' audience.`}
        </p>
      )}

      <UploadModal
        open={uploadModalOpen}
        onOpenChange={setUploadModalOpen}
        supportedExtensions={["csv", "json", "tsv"]}
        onSelect={handleSelectFile}
      />
    </Fragment>
  );
};

export default ConversationPrompt;
