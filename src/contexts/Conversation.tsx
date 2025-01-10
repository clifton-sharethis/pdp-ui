import { createContext, useContext, useRef } from "react";
import { useParams } from "react-router";
import { StoreApi, UseBoundStore } from "zustand";
import { useStoreWithEqualityFn } from "zustand/traditional";

import createConversationUIStore, {
  ConversationUIStore,
} from "../hooks/createConversationUIStore";

type ConversationStoreContextValue = UseBoundStore<
  StoreApi<ConversationUIStore>
>;

const ConversationUIStoreContext =
  createContext<ConversationStoreContextValue | null>(null);

export const ConversationUIStoreProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const storeRef = useRef<ConversationStoreContextValue>();
  const params = useParams();
  const conversationId = params.id;

  if (!conversationId) {
    throw new Error("Missing conversationId");
  }

  if (!storeRef.current) {
    storeRef.current = createConversationUIStore(conversationId);
  }

  return (
    <ConversationUIStoreContext.Provider value={storeRef.current}>
      {children}
    </ConversationUIStoreContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useConversationUIStore = () => {
  const store = useContext(ConversationUIStoreContext);
  if (!store) {
    throw new Error("Missing ConversationStoreProvider");
  }
  return useStoreWithEqualityFn<StoreApi<ConversationUIStore>>(store);
};

export default ConversationUIStoreContext;
