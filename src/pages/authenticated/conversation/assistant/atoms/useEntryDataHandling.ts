import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import debouncePromise from "debounce-promise";
import { useMemo } from "react";
import { toast } from "sonner";

import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import downloadCSV from "@/lib/downloadCSV";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import {
  GraphMetric,
  ShowGraph,
  isShowGraph,
} from "@/models/HistoryItem/Graph";
import { getConversationQueryKey } from "@/queries/conversation";

function updateConversationEntryGraph<TEntryGraph extends ShowGraph["graph"]>(
  conversation: Conversation,
  historyIndex: string,
  updates: Partial<TEntryGraph>
): Conversation {
  return {
    ...conversation,
    history: conversation.history.map((entry) => {
      if (entry.historyIndex === historyIndex) {
        if (isShowGraph(entry)) {
          return {
            ...entry,
            graph: {
              ...entry.graph,
              ...updates,
            },
          };
        }
      }
      return entry;
    }),
  };
}

const debouncedUpdateConversation = debouncePromise(
  API.updateConversation,
  2000
);

function useEntryDataHandling<
  TEntryGraph extends ShowGraph["graph"],
  TResultData extends { key: string },
>({
  data,
  historyIndex,
  getIterableData,
  dataKey,
  csvHeaders,
}: {
  data: TEntryGraph["data"];
  historyIndex: string;
  getIterableData: (data: TEntryGraph["data"]) => TResultData[];
  dataKey?: keyof TEntryGraph["data"];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  csvHeaders?: { label: string; key: keyof TResultData; [x: string]: any }[];
}) {
  const queryClient = useQueryClient();

  const { data: conversation } = useCurrentConversation();
  const conversationId = conversation?._id;

  const onMutateConversation = (newConversation: Conversation) => {
    if (!conversationId) return { previousConversation: undefined, newConversation };
    
    const previousConversation = queryClient.getQueryData<Conversation>(
      getConversationQueryKey(conversationId)
    );
    queryClient.setQueryData(
      getConversationQueryKey(conversationId),
      newConversation
    );
    return { previousConversation, newConversation };
  };

  const conversationMutation = useMutation({
    mutationFn: (newConversation: Conversation) => {
      if (!conversationId) throw new Error("No conversation ID");
      return debouncedUpdateConversation(conversationId, newConversation);
    },
    mutationKey: ["conversation", conversationId],
    onMutate: onMutateConversation,
    onError: (_err, _variables, context) => {
      toast.error(
        "Failed to update your visualization, please try again or contact support."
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

  const { data: graphData, isLoading: isGraphDataLoading } = useQuery({
    queryKey: ["graphData", conversationId, historyIndex],
    queryFn: () => {
      if (!conversationId) throw new Error("No conversation ID");
      return API.getEntryData<TEntryGraph["data"]>({
        conversationId: conversationId,
        historyIndex: historyIndex as string,
      });
    },
    enabled: !!historyIndex && !!conversationId,
  });

  const graphDataMutation = useMutation({
    mutationFn: async (newConversation: Conversation) => {
      if (!conversationId) throw new Error("No conversation ID");
      await API.createEntryData({
        conversationId: conversationId,
        historyIndex: historyIndex as string,
        data,
      });
      await API.updateConversation(conversationId, newConversation);
    },
    mutationKey: ["graphData", conversationId, historyIndex],
    onMutate: async (newConversation) => {
      queryClient.setQueryData(["graphData", conversationId, historyIndex], {
        conversationId: conversationId,
        historyIndex: historyIndex as string,
        data,
      });
      return onMutateConversation(newConversation);
    },
    onError: (_err, _variables, context) => {
      toast.error(
        "Failed to update your visualization, please try again or contact support."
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

      queryClient.setQueryData(
        ["graphData", conversationId, historyIndex],
        undefined
      );
    },
  });

  const handleClearFilters = () => {
    if (
      !graphData ||
      !historyIndex ||
      !conversation ||
      typeof data === "string" ||
      typeof data === "number"
    )
      return;

    // Reset the data to the fullData
    const newConversation = updateConversationEntryGraph<TEntryGraph>(
      conversation,
      historyIndex,
      {
        data: graphData.data,
        spaceOptimized: false,
      } as Partial<TEntryGraph>
    );

    conversationMutation.mutate(newConversation);
  };

  const handleSelectKeys = (keys: string[]) => {
    if (keys.length === 0) {
      handleClearFilters();
      return;
    }

    if (
      !historyIndex ||
      !conversation ||
      typeof data === "string" ||
      typeof data === "number"
    )
      return;
    let newData = {};

    // If no graphData, that means there's no graphData entry for it yet, so newData is based on current Data, otherwise newData is based on fullData stored
    if (!graphData) {
      const newDataEntries = keys.map((key) => [
        key,
        dataKey
          ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (data[dataKey] as Record<string, any>)[key]
          : data[key as keyof TEntryGraph["data"]],
      ]);
      newData = Object.fromEntries(newDataEntries);
    } else {
      const newDataEntries = keys.map((key) => [
        key,
        dataKey
          ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (graphData.data[dataKey] as Record<string, any>)[key]
          : graphData.data[key as keyof TEntryGraph["data"]],
      ]);
      newData = Object.fromEntries(newDataEntries);
    }

    const newConversation = updateConversationEntryGraph(
      conversation,
      historyIndex,
      {
        data: dataKey
          ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
            { ...(data as Record<string, any>), [dataKey]: newData }
          : newData,
        spaceOptimized: true,
      }
    );

    // When there's no graphData, create graphData and then updateConversation.
    if (!graphData) {
      graphDataMutation.mutate(newConversation);
    } else {
      conversationMutation.mutate(newConversation);
    }
  };

  const handleChangeMetric = (metric: GraphMetric) => {
    if (!historyIndex || !conversation) return;

    const newConversation = updateConversationEntryGraph(
      conversation,
      historyIndex,
      {
        metric,
      }
    );

    conversationMutation.mutate(newConversation);
  };

  const handleChangeTitle = (title: string) => {
    if (!historyIndex || !conversation) return;

    const newConversation = updateConversationEntryGraph(
      conversation,
      historyIndex,
      {
        title,
      }
    );

    conversationMutation.mutate(newConversation);
  };

  const handleChangeDescription = (description: string) => {
    if (!historyIndex || !conversation) return;

    const newConversation = updateConversationEntryGraph(
      conversation,
      historyIndex,
      {
        description,
      }
    );

    conversationMutation.mutate(newConversation);
  };

  const fullEntryData = useMemo(
    () => (!graphData ? [] : getIterableData(graphData.data)),
    [graphData, getIterableData]
  );

  const [dataIterator, selectedKeys] = useMemo(() => {
    if (typeof data === "string" || typeof data === "number") return [[], []];

    const dataIterator = getIterableData(data);
    const selectedKeys = new Set(dataIterator.map(({ key }) => key));

    return [dataIterator, Array.from(selectedKeys)];
  }, [data, getIterableData]);

  const handleDownloadCSV = () => {
    const csvData = dataIterator.map((value) => {
      const row = csvHeaders!.map(({ key }) => value[key]);
      return row;
    });

    downloadCSV(
      csvHeaders!.map(({ label }) => label),
      csvData,
      "data"
    );
  };

  const isEmpty = dataIterator.length === 0;

  return {
    dataIterator,
    fullEntryData,
    selectedKeys,
    onClearFilters: handleClearFilters,
    onSelectKeys: handleSelectKeys,
    onChangeMetric: handleChangeMetric,
    onDownloadCSV: csvHeaders ? handleDownloadCSV : undefined,
    onChangeTitle: handleChangeTitle,
    onChangeDescription: handleChangeDescription,
    isEmpty,
    isPending:
      isGraphDataLoading ||
      conversationMutation.isPending ||
      graphDataMutation.isPending,
    isGraphDataLoading,
  };
}

export default useEntryDataHandling;
