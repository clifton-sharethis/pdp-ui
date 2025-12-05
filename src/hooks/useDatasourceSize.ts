import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";

import { API } from "@/lib/services/api";
import { useUserStore } from "@/stores/use-user-store";

import { useCurrentConversation } from "./useCurrentConversation";

interface UseDatasourceSizeOptions {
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

export default function useDatasourceSize(options?: UseDatasourceSizeOptions) {
  const { showToast = true, requireHistory = true } = options || {};

  // MARK: stores
  const { currentOrganization } = useUserStore();
  const { data: conversation } = useCurrentConversation();

  // MARK: queries
  const conversationId = conversation?._id;

  const {
    data: size,
    isError: isSizeError,
    isFetched: isSizeFetched,
  } = useQuery({
    queryKey: [
      "datasourceSize",
      currentOrganization?._id,
      conversation?.dataSource?._id,
    ],
    queryFn: () =>
      API.getDatasourceSize(
        currentOrganization!._id,
        conversation!.dataSource!._id!
      ),
    enabled: requireHistory
      ? !!conversationId &&
        !!conversation?.history.length &&
        !!conversation!.dataSource!._id &&
        !!currentOrganization!._id
      : !!conversationId &&
        !!conversation?.dataSource?._id &&
        !!currentOrganization?._id,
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

  return { size, isSizeError, isSizeLoading: !isSizeFetched };
}
