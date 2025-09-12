import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";

import { API } from "@/lib/services/api";
import { useUserStore } from "@/stores/use-user-store";

import { useCurrentConversation } from "./useCurrentConversation";

export default function useDatasourceSize() {
  const { _id: userId, currentOrganization } = useUserStore();
  const { data: conversation } = useCurrentConversation();
  const conversationId = conversation?._id;

  const {
    data: size,
    isError: isSizeError,
    isFetched: isSizeFetched,
  } = useQuery({
    // TODO: query keys should be reviewed
    queryKey: [
      "organizations",
      "current",
      userId,
      currentOrganization?._id,
      "datasource",
      "size",
    ],
    queryFn: () =>
      API.getDatasourceSize(
        currentOrganization!._id,
        conversation!.dataSource!._id!
      ),
    enabled:
      !!conversationId &&
      !!conversation?.history.length &&
      !!conversation!.dataSource!._id &&
      !!currentOrganization!._id,
  });

  useEffect(() => {
    if (isSizeError) {
      toast.error(
        "There was an issue fetching the audience size. Please reload the page or contact support."
      );
    }
  }, [isSizeError]);

  return { size, isSizeError, isSizeLoading: !isSizeFetched };
}
