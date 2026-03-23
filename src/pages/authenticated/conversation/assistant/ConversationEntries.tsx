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

import StackedChangeLogs from "@/components/StackedChangeLogs";
import { useConversationUIStore } from "@/contexts/Conversation";
import { scaleOpacitySlow } from "@/lib/transitions";
import { Conversation } from "@/models/Conversation";
import { HistoryItem } from "@/models/HistoryItem";
import { hasDeltaContent } from "@/models/HistoryItem/Common";

import { Entry } from "./Entry";
import PromptSuggestions from "./PromptSuggestions";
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
    const hasUserMessages = conversation!.history.length >= 2;

    return conversation!.history.filter((entry) => {
      if (entry.displayArea === "RIGHT_PANEL") return false;

      // Hide the welcome message once the user has sent a message
      if (
        hasUserMessages &&
        entry.historyIndex === "0" &&
        entry.role === "assistant" &&
        !entry.thread
      ) {
        return false;
      }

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

  const isDisplayableChangeLog = useCallback(
    (entry: HistoryItem): boolean => {
      if (entry.contentType !== "change_log") return false;
      if (!entry.delta || !entry.actionId) return false;

      const { hasAdditions, hasRemovals } = hasDeltaContent(entry.delta);
      if (!hasAdditions && !hasRemovals) return false;

      // Use the view thread (not entry.thread) to match ConversationEntries filter
      const displayThreads = entry.displayThreads;
      if (!displayThreads || displayThreads.length === 0) return false;
      if (!displayThreads.map((t) => t.toLowerCase()).includes(thread.toLowerCase())) return false;

      return true;
    },
    [thread]
  );

  const groupedEntries = useMemo(() => {
    const result: (HistoryItem | HistoryItem[])[] = [];
    let currentGroup: HistoryItem[] = [];

    for (const entry of paginatedEntries) {
      if (isDisplayableChangeLog(entry)) {
        // Displayable change_log - add to current group
        currentGroup.push(entry);
      } else if (entry.contentType === "change_log") {
        // Non-displayable change_log (empty delta) - skip without breaking sequence
        // These render nothing anyway since ActionChangeLog returns null for empty deltas
        continue;
      } else {
        // Non-change_log entry - flush group and add as standalone
        if (currentGroup.length > 0) {
          result.push(
            currentGroup.length === 1 ? currentGroup[0] : [...currentGroup]
          );
          currentGroup = [];
        }
        result.push(entry);
      }
    }

    if (currentGroup.length > 0) {
      result.push(
        currentGroup.length === 1 ? currentGroup[0] : [...currentGroup]
      );
    }

    return result;
  }, [paginatedEntries, isDisplayableChangeLog]);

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
      }, 300);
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

  // MARK: render
  return (
    <div
      className={twMerge("py-2 lg:py-4", className)}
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
      <ul className={classNames("flex flex-col gap-6 w-full pt-1")}>
        {groupedEntries.map((item) =>
          Array.isArray(item) ? (
            <StackedChangeLogs
              key={`stack-${item[item.length - 1].historyIndex}`}
              entries={item}
            />
          ) : (
            <Entry key={`entry-${item.historyIndex}`} {...item} />
          )
        )}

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

        <PromptSuggestions
          conversation={conversation}
          thread={thread}
          disabled={streamedMessage.loading}
        />
      </ul>
    </div>
  );
};

export default ConversationEntries;
