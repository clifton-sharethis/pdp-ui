import { Transition } from "@headlessui/react";
import classNames from "classnames";
import { Loader2 } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { twMerge } from "tailwind-merge";

import { useConversationUIStore } from "@/contexts/Conversation";
import { scaleOpacitySlow } from "@/lib/transitions";
import { Conversation } from "@/models/Conversation";

import { Entry } from "./Entry";
import StreamedMessage from "./StreamedMessage";

interface ConversationEntriesProps {
  className?: string;
  conversation: Conversation;
  thread?: string;
}

const PAGE_SIZE = 6;

const ConversationEntries: React.FC<ConversationEntriesProps> = ({
  className,
  conversation,
  thread = "main",
}) => {
  // MARK: resources
  const scrollableContainer = useRef<HTMLDivElement>(null);
  const intersection = useRef<HTMLDivElement>(null);
  const prevThreadHistoryLength = useRef(0);

  // MARK: stores
  const { streamedMessage } = useConversationUIStore();

  // MARK: state
  const [page, setPage] = useState(1);
  const [lastScrollHeight, setLastScrollHeight] = useState(0);

  // MARK: memos
  const threadHistory = useMemo(() => {
    return conversation!.history.filter((entry) => {
      if (entry.displayArea === "RIGHT_PANEL") return false;

      if (entry.contentType === "change_log" && entry.displayThreads) {
        return entry.displayThreads
          .map((t) => t.toLowerCase())
          .includes(thread.toLowerCase());
      }

      // Original logic for non-change_log entries
      if (thread === "main" && !entry.thread) {
        return true;
      }
      return entry.thread === thread;
    });
  }, [conversation, thread]);

  const maxPage = useMemo(
    () => Math.ceil(threadHistory.length / PAGE_SIZE) || 1,
    [threadHistory.length]
  );

  const reachedLastPage = useMemo(() => page === maxPage, [maxPage, page]);

  const paginatedEntries = useMemo(
    () =>
      threadHistory.slice(
        Math.max(0, threadHistory.length - PAGE_SIZE * page),
        threadHistory.length
      ),
    [threadHistory, page]
  );

  const scrollChatToBottom = useCallback((smooth: boolean) => {
    scrollableContainer.current?.scrollTo({
      top: scrollableContainer.current?.scrollHeight,
      behavior: smooth ? "smooth" : "instant",
    });
  }, []);

  // MARK: effects
  useEffect(
    function scrollToBottomOnMount() {
      setTimeout(() => {
        scrollChatToBottom(false);
      }, 100);
    },
    [scrollChatToBottom]
  );

  useEffect(
    function scrollOnHistoryLengthChange() {
      setTimeout(() => {
        if (threadHistory.length !== prevThreadHistoryLength.current) {
          scrollChatToBottom(true);
          prevThreadHistoryLength.current = threadHistory.length;
        }
      }, 100);
    },
    [threadHistory.length, scrollChatToBottom]
  );

  useEffect(
    function scrollOnStreamedMessageUpdate() {
      if (streamedMessage.loading && streamedMessage.steps.length > 0) {
        setTimeout(() => {
          scrollChatToBottom(true);
        }, 100);
      }
    },
    [streamedMessage.loading, streamedMessage.steps.length, scrollChatToBottom]
  );

  useEffect(
    function restoreScrollPositionOnPageChange() {
      if (scrollableContainer.current) {
        scrollableContainer.current.scrollTop =
          scrollableContainer.current.scrollHeight - lastScrollHeight;
      }
    },
    [lastScrollHeight, page]
  );

  useLayoutEffect(
    function setupIntersectionObserver() {
      if (intersection.current) {
        const observer = new IntersectionObserver(
          (entries) => {
            if (entries[0].isIntersecting) {
              setPage((page) => page + 1);

              setLastScrollHeight(
                scrollableContainer.current?.scrollHeight || 0
              );
            }
          },
          { threshold: 0.5 }
        );
        observer.observe(intersection.current as Element);
        return () => observer.disconnect();
      }
    },
    [maxPage, page]
  );

  return (
    <div
      className={twMerge("px-2 lg:px-4 py-2 lg:py-4", className)}
      ref={scrollableContainer}
    >
      {maxPage > 1 && !reachedLastPage && (
        <div
          key="loading-spinner"
          ref={intersection}
          className="grid place-items-center h-10"
        >
          <Loader2 className="animate-spin text-royal" />
        </div>
      )}
      <ul
        className={classNames(
          "flex flex-col gap-4 mb-4 w-full pt-1",
          className
        )}
      >
        {paginatedEntries.map((entry) => (
          <Entry key={`entry-${entry.historyIndex}`} {...entry} />
        ))}

        <Transition
          {...scaleOpacitySlow}
          show={
            streamedMessage.loading &&
            (streamedMessage.thread === thread ||
              (!streamedMessage.thread && thread === "main"))
          }
        >
          <StreamedMessage />
        </Transition>
      </ul>
    </div>
  );
};

export default ConversationEntries;
