import { toast } from "sonner";

import { API } from "@/lib/services/api";
import { create } from "@/lib/zustand-wrappers";
import { Conversation } from "@/models/Conversation";
import { HistoryItem } from "@/models/HistoryItem";
import { ShowGraph } from "@/models/HistoryItem/Graph";

interface StreamedStep {
  status: "error" | "finished" | "success";
  loading: boolean;
  message?: string;
  audience?: Conversation["audience"];
  historyItem?: HistoryItem;
}

interface StreamedMessage {
  steps: StreamedStep[];
  loading: boolean;
  thread?: string;
}

interface ConversationState {
  id: string;
  entries: HistoryItem[];
  nextStepEntry: HistoryItem | null;
  lastEntry?: HistoryItem;
  conversation?: Conversation;
  waitingResponse: boolean;
  streamedMessage: StreamedMessage;
}

interface ConversationActions {
  refreshConversation: (conversation: Conversation) => Promise<void>;
  loadConversation: () => Promise<void>;
  updateConversation: (conversation: Conversation) => Promise<void>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updateStreamedMessage: (data: any, thread?: string) => void;
  resetStreamedMessage: () => void;
  updateEntryGraph: <T extends ShowGraph>(
    historyIndex: string,
    newGraph: Partial<T["graph"]>
  ) => Promise<void>;
}

export type ConversationUIStore = ConversationState & ConversationActions;

export const conversationStoreInitialState: Omit<ConversationState, "id"> = {
  entries: [],
  nextStepEntry: null,
  waitingResponse: true,
  streamedMessage: {
    steps: [],
    loading: false,
  },
};

const createConversationUIStore = (id: string) =>
  create<ConversationUIStore>((set, get) => ({
    ...conversationStoreInitialState,
    id,
    refreshConversation: async (conversation: Conversation) => {
      set({ waitingResponse: true });
      const normalizedEntries: HistoryItem[] = conversation.history?.map(
        (entry: HistoryItem, historyIndex: number) => ({
          ...entry,
          historyIndex: `${historyIndex}`,
        })
      );

      const entries = normalizedEntries.filter(
        (entry) => entry.displayArea !== "RIGHT_PANEL"
      );

      const lastEntry = conversation.history?.[normalizedEntries.length - 1];
      let nextStepEntry: HistoryItem | null = null;

      if (
        lastEntry?.displayArea === "RIGHT_PANEL" &&
        lastEntry?.acknowledged !== true &&
        lastEntry?.highlightField !== undefined
      ) {
        nextStepEntry = lastEntry;
      }

      set({
        conversation,
        entries,
        nextStepEntry,
        waitingResponse: false,
      });
    },
    loadConversation: async () => {
      const id = get().id;
      if (!id) throw new Error("No conversation id");

      const conversation = await API.loadConversation(id);
      get().refreshConversation(conversation);
    },
    updateConversation: async (newConversation: Conversation) => {
      const conversation = await API.updateConversation(
        get().id,
        newConversation
      );
      get().refreshConversation(conversation);
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    updateStreamedMessage: (data: any, thread?: string) => {
      set((state) => {
        if (data.historyItem !== undefined) {
          return state;
        }

        if (!data.message) {
          return state;
        }

        if (data.status === "error") {
          toast.error(data.message);
          return state;
        }

        const newStep = { ...data, loading: true };
        const newSteps = state.streamedMessage.steps
          .map((step) => ({ ...step, loading: false }))
          .concat(newStep);

        return {
          ...state,
          streamedMessage: {
            steps: newSteps,
            loading: newStep.status === "success",
            thread: thread || state.streamedMessage.thread,
          },
        };
      });
    },
    resetStreamedMessage: () => {
      set({
        streamedMessage: {
          steps: [],
          loading: false,
          thread: undefined,
        },
      });
    },

    // retryLastMessage: async () => {
    //   const { entries } = get();
    //   const lastFailedEntry = entries.find((entry) => entry.failed);

    //   if (!lastFailedEntry) return;

    //   set({
    //     entries: entries
    //       .map((entry) =>
    //         entry.historyIndex === lastFailedEntry.historyIndex
    //           ? undefined
    //           : entry
    //       )
    //       .filter(Boolean) as unknown as HistoryItem[],
    //   });

    //   await get().replyText(lastFailedEntry.content);
    // },

    updateEntryGraph: async (historyIndex, newGraph) => {
      const { entries, conversation, refreshConversation } = get();

      const entry = entries.find(
        (entry) => entry.historyIndex === historyIndex
      ) as ShowGraph;

      if (!entry)
        throw new Error(
          "There was a problem updating the message, please contact support"
        );

      if (!conversation) return;

      const newEntry = {
        ...entry,
        graph: { ...entry.graph, ...newGraph },
      };

      const newEntries = conversation.history.map((entry) =>
        entry.historyIndex === historyIndex ? newEntry : entry
      );

      const newConversation = {
        ...conversation,
        history: newEntries,
      } as Conversation;

      // Set new conversation and call refreshConversation
      set({ conversation: newConversation });
      refreshConversation(newConversation);

      // Update the conversation, but debounce that API call for 5 seconds

      // try {
      //   await updateConversation(newConversation);
      // } catch (error) {
      //   set({ entries, conversation });
      //   throw new Error("There was a problem updating the message");
      // }
    },
  }));

export default createConversationUIStore;
