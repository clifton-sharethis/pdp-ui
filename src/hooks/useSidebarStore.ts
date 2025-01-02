import { create } from "@/lib/zustand-wrappers";
import { persist } from "zustand/middleware";

interface SidebarState {
  isOpen: boolean;
  mode: "dynamic" | "flow";
  isMobile: boolean;
}

interface SidebarActions {
  openSidebar: () => void;
  closeSidebar: () => void;
  toggleSidebar: () => void;
  setMode: (mode: SidebarState["mode"]) => void;
  setModeWithMobile: (mode: SidebarState["mode"], isMobile: boolean) => void;
  setIsMobile: (isMobile: boolean) => void;
}

type SidebarStore = SidebarState & SidebarActions;

const useSidebarStore = create(
  persist<SidebarStore>(
    (set) => ({
      isOpen: true,
      mode: "flow",
      isMobile: false,
      openSidebar: () => set({ isOpen: true }),
      closeSidebar: () =>
        set((state) => {
          if (state.mode === "dynamic" || state.isMobile) {
            return { isOpen: false };
          }
          return state;
        }),
      toggleSidebar: () => set((state) => ({ isOpen: !state.isOpen })),
      setMode: (mode) =>
        set((state) => ({
          mode,
          isOpen: mode === "flow" && !state.isMobile,
        })),
      setModeWithMobile: (mode, isMobile) =>
        set({
          mode,
          isMobile,
          isOpen: isMobile ? false : mode === "flow",
        }),
      setIsMobile: (isMobile) => set({ isMobile }),
    }),
    { name: "@apa/sidebar" },
  ),
);

export default useSidebarStore;
