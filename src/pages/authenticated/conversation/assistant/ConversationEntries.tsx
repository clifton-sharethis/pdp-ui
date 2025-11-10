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
  thread,
}) => {
  const [page, setPage] = useState(1);
  const [lastScrollHeight, setLastScrollHeight] = useState(0);
  const prevEntriesLength = useRef(conversation!.history.length);
  const scrollableContainer = useRef<HTMLDivElement>(null);
  const intersection = useRef<HTMLDivElement>(null);
  const { streamedMessage } = useConversationUIStore();

  const scrollChatToBottom = useCallback((smooth: boolean) => {
    scrollableContainer.current?.scrollTo({
      top: scrollableContainer.current?.scrollHeight,
      behavior: smooth ? "smooth" : "instant",
    });
  }, []);

  useEffect(() => {
    setTimeout(() => {
      scrollChatToBottom(false);
    }, 300);
  }, [scrollChatToBottom]);

  useEffect(() => {
    setTimeout(() => {
      if (conversation!.history.length !== prevEntriesLength.current) {
        scrollChatToBottom(true);
        prevEntriesLength.current = conversation!.history.length;
      }
    }, 300);
  }, [conversation, scrollChatToBottom]);

  // Scroll when streamed message is added
  useEffect(() => {
    if (streamedMessage.steps.length > 0) {
      scrollChatToBottom(true);
    }
  }, [scrollChatToBottom, streamedMessage.steps]);

  useEffect(() => {
    if (scrollableContainer.current) {
      scrollableContainer.current.scrollTop =
        scrollableContainer.current.scrollHeight - lastScrollHeight;
    }
  }, [lastScrollHeight, page]);

  const maxPage = useMemo(
    () => Math.ceil(conversation!.history.length / PAGE_SIZE) || 1,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [conversation!.history.length]
  );
  const reachedLastPage = useMemo(() => page === maxPage, [maxPage, page]);

  useLayoutEffect(() => {
    if (intersection.current) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            setPage((page) => page + 1);

            setLastScrollHeight(scrollableContainer.current?.scrollHeight || 0);
          }
        },
        { threshold: 0.5 }
      );
      observer.observe(intersection.current as Element);
      return () => observer.disconnect();
    }
  }, [maxPage, page]);

  const paginatedEntries = useMemo(
    () =>
      conversation!.history
        .filter((entry) => {
          if (entry.displayArea === "RIGHT_PANEL") return false;

          // If thread is specified, filter by thread
          if (thread) {
            return entry.thread === thread;
          }

          // If no thread specified, show
          return true;
        })
        .slice(
          Math.max(0, conversation!.history.length - PAGE_SIZE * page),
          conversation!.history.length
        ),
    [conversation, page, thread]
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

        <Transition {...scaleOpacitySlow} show={streamedMessage.loading}>
          <StreamedMessage />
        </Transition>
      </ul>
    </div>
  );
};

export default ConversationEntries;
