import { createContext, useContext, useState, ReactNode } from "react";

import { ActionDefinition } from "@/models/HistoryItem/Common";

interface ConversationActionContextType {
  selectedAction: ActionDefinition | null;
  modalOpen: boolean;
  loadingActionId: string | null;
  applyingActionId: string | null;
  setSelectedAction: (action: ActionDefinition | null) => void;
  setModalOpen: (open: boolean) => void;
  setLoadingActionId: (actionId: string | null) => void;
  setApplyingActionId: (actionId: string | null) => void;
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
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);
  const [applyingActionId, setApplyingActionId] = useState<string | null>(null);

  return (
    <ConversationActionContext.Provider
      value={{
        selectedAction,
        modalOpen,
        loadingActionId,
        applyingActionId,
        setSelectedAction,
        setModalOpen,
        setLoadingActionId,
        setApplyingActionId,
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
