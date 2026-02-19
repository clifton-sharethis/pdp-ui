import { create } from "zustand";

type LookalikeModelModalState = {
  openSignal: any;
  requestOpen: any;
  resetOpenSignal: any;
};

export const useLookalikeModelModalStore =
  create<LookalikeModelModalState>((set) => ({
    openSignal: 0,
    requestOpen: () =>
      set((state) => ({
        openSignal: state.openSignal + 1,
      })),
    resetOpenSignal: () => set({ openSignal: 0 }),
  }));
