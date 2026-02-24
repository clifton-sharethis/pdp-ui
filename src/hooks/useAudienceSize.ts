import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";

import { API } from "@/lib/services/api";

import { useCurrentConversation } from "./useCurrentConversation";

interface UseAudienceSizeOptions {
  /**
   * Whether to show toast error messages
   * @default true
   */
  showToast?: boolean;
  /**
   * Whether to require conversation history to be present
   * @default true
   */
  requireHistory?: boolean;
}

export default function useAudienceSize(options?: UseAudienceSizeOptions) {
  const { showToast = true, requireHistory = true } = options || {};

  // MARK: stores
  const { data: conversation } = useCurrentConversation();

  // MARK: queries
  const conversationId = conversation?._id;

  const {
    data: size,
    isError: isSizeError,
    isFetched: isSizeFetched,
    isFetching: isSizeFetching,
  } = useQuery({
    queryKey: ["audienceSize", conversationId],
    queryFn: () => API.getScale(conversationId!),
    enabled: requireHistory
      ? !!conversationId && !!conversation?.history?.length
      : !!conversationId,
  });

  // MARK: effects
  useEffect(
    function showToastOnError() {
      if (isSizeError && showToast) {
        toast.error(
          "There was an issue fetching the audience size. Please reload the page or contact support."
        );
      }
    },
    [isSizeError, showToast]
  );

  return { size, isSizeLoading: !isSizeFetched || isSizeFetching, isSizeError };
}
