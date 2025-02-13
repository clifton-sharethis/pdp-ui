import { create as _create } from "zustand";
import type { StateCreator } from "zustand";

// https://docs.pmnd.rs/zustand/guides/how-to-reset-state for reference
const storeResetFns = new Set<() => void>();

export const resetAllStores = () => {
  storeResetFns.forEach((resetFn) => {
    resetFn();
  });
};

export const create = (<S>(createState: StateCreator<S>) => {
  const store = _create(createState);
  const initialState = store.getState();
  storeResetFns.add(() => store.setState(initialState, true));
  return store;
}) as typeof _create;
