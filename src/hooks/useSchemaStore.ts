import { create } from "zustand";

import { API } from "../lib/services/api";

interface SchemaState {
  schema: any;
}

interface SchemaActions {
  refresh: () => void;
}

type Schema = SchemaState & SchemaActions;

const initialState: SchemaState = {
  schema: {},
};

const useSchemaStore = create<Schema>((set) => ({
  ...initialState,
  refresh: async () => {
    const schema = await API.getConversationTrainingArgumentsSchemaData();
    set({ schema });
  },
}));

export default useSchemaStore;
