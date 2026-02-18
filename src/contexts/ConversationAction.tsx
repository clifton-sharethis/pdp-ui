import { createContext, useContext, useState, useCallback, ReactNode } from "react";

import { ActionDefinition } from "@/models/HistoryItem/Common";

interface ConversationActionContextType {
  selectedAction: ActionDefinition | null;
  modalOpen: boolean;
  autoscaleModalOpen: boolean;
  loadingActionId: string | null;
  applyingActionId: string | null;
  setSelectedAction: (action: ActionDefinition | null) => void;
  setModalOpen: (open: boolean) => void;
  setAutoscaleModalOpen: (open: boolean) => void;
  setLoadingActionId: (actionId: string | null) => void;
  setApplyingActionId: (actionId: string | null) => void;
  // Keyword tracking for managing when to regenerate suggestions
  setLastKeywordsForThread: (thread: string, keywords: string[]) => void;
  getLastKeywordsForThread: (thread: string) => string[] | undefined;
}

const ConversationActionContext = createContext<
  ConversationActionContextType | undefined
>(undefined);

export const ConversationActionProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [selectedAction, setSelectedAction] = useState<ActionDefinition | null>(
    null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [autoscaleModalOpen, setAutoscaleModalOpen] = useState(false);
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);
  const [applyingActionId, setApplyingActionId] = useState<string | null>(null);
  const [lastKeywordsForThread, setLastKeywordsForThreadState] = useState<
    Record<string, string[]>
  >({});

  const setLastKeywordsForThread = useCallback(
    (thread: string, keywords: string[]) => {
      setLastKeywordsForThreadState((prev) => ({
        ...prev,
        [thread]: [...keywords].sort(),
      }));
    },
    []
  );

  const getLastKeywordsForThread = useCallback(
    (thread: string): string[] | undefined => {
      return lastKeywordsForThread[thread];
    },
    [lastKeywordsForThread]
  );

  return (
    <ConversationActionContext.Provider
      value={{
        selectedAction,
        modalOpen,
        autoscaleModalOpen,
        loadingActionId,
        applyingActionId,
        setSelectedAction,
        setModalOpen,
        setAutoscaleModalOpen,
        setLoadingActionId,
        setApplyingActionId,
        setLastKeywordsForThread,
        getLastKeywordsForThread,
      }}
    >
      {children}
    </ConversationActionContext.Provider>
  );
};

export const useConversationAction = () => {
  const context = useContext(ConversationActionContext);
  if (context === undefined) {
    throw new Error(
      "useConversationAction must be used within a ConversationActionProvider"
    );
  }
  return context;
};
