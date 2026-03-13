import { create } from "zustand";

type PurchaseBasedDataModalState = {
  openSignal: number;
  requestOpen: () => void;
  resetOpenSignal: () => void;
};

export const usePurchaseBasedDataModalStore =
  create<PurchaseBasedDataModalState>((set) => ({
    openSignal: 0,
    requestOpen: () =>
      set((state) => ({
        openSignal: state.openSignal + 1,
      })),
    resetOpenSignal: () => set({ openSignal: 0 }),
  }));
