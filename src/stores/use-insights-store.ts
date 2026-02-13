import debouncePromise from "debounce-promise";

import { API } from "@/lib/services/api";
import { create } from "@/lib/zustand-wrappers";
import { Conversation } from "@/models/Conversation";
import {
  CHART_VALUE_MAP,
  VALUE_TO_CHART_MAP,
  IMPLEMENTED_CHARTS,
} from "@/pages/authenticated/conversation/custom-insights/chartConfigs";

type InsightsState = {
  conversationId: string | null;
  orgId: string | null;
  visibleCharts: Set<string>;
  isInitialized: boolean;

  // Actions
  initFromConversation: (
    conversation: Conversation,
    orgId: string,
    orgDefaultCharts?: string[]
  ) => void;
  isChartHidden: (chartId: string) => boolean;
  hideChart: (chartId: string) => void;
  showChart: (chartId: string) => void;
  applyBulkChanges: (visibility: Record<string, boolean>) => void;
  reset: () => void;
};

const debouncedSaveInsights = debouncePromise(
  async (
    conversationId: string,
    insights: { value: string }[],
    orgId?: string
  ) => {
    return API.saveConversationInsights(conversationId, insights, orgId);
  },
  2000
);

function saveVisibleCharts(
  conversationId: string | null,
  orgId: string | null,
  visibleCharts: Set<string>
) {
  if (!conversationId) return;

  const insights = Array.from(visibleCharts)
    .map((id) => CHART_VALUE_MAP[id])
    .filter(Boolean)
    .map((value) => ({ value }));
  debouncedSaveInsights(conversationId, insights, orgId ?? undefined);
}

const initialState = {
  conversationId: null as string | null,
  orgId: null as string | null,
  visibleCharts: new Set<string>(),
  isInitialized: false,
};

export const useInsightsStore = create<InsightsState>((set, get) => ({
  ...initialState,

  initFromConversation: (
    conversation: Conversation,
    orgId: string,
    orgDefaultCharts?: string[]
  ) => {
    const currentState = get();

    // Skip re-initialization if already initialized for the same conversation+org
    if (
      currentState.isInitialized &&
      currentState.conversationId === conversation._id &&
      currentState.orgId === orgId
    ) {
      return;
    }

    const savedInsights = conversation.insights?.[orgId];

    let visibleCharts: Set<string>;

    if (savedInsights && savedInsights.length > 0) {
      // Convert saved values to chart IDs
      visibleCharts = new Set(
        savedInsights
          .map((insight) => VALUE_TO_CHART_MAP[insight.value])
          .filter(Boolean)
      );
    } else if (orgDefaultCharts && orgDefaultCharts.length > 0) {
      // Use org-level default charts
      visibleCharts = new Set(
        orgDefaultCharts
          .map((value) => VALUE_TO_CHART_MAP[value])
          .filter(Boolean)
      );
    } else {
      // Default: all implemented charts are visible
      visibleCharts = new Set(IMPLEMENTED_CHARTS);
    }

    set({
      conversationId: conversation._id,
      orgId,
      visibleCharts,
      isInitialized: true,
    });
  },

  isChartHidden: (chartId: string) => {
    const { visibleCharts } = get();
    return !visibleCharts.has(chartId);
  },

  hideChart: (chartId: string) => {
    const { visibleCharts, conversationId, orgId } = get();
    const newVisibleCharts = new Set(visibleCharts);
    newVisibleCharts.delete(chartId);

    set({ visibleCharts: newVisibleCharts });
    saveVisibleCharts(conversationId, orgId, newVisibleCharts);
  },

  showChart: (chartId: string) => {
    const { visibleCharts, conversationId, orgId } = get();
    const newVisibleCharts = new Set(visibleCharts);
    newVisibleCharts.add(chartId);

    set({ visibleCharts: newVisibleCharts });
    saveVisibleCharts(conversationId, orgId, newVisibleCharts);
  },

  applyBulkChanges: (visibility: Record<string, boolean>) => {
    const { conversationId, orgId } = get();
    const newVisibleCharts = new Set<string>();

    Object.entries(visibility).forEach(([chartId, isVisible]) => {
      if (isVisible && IMPLEMENTED_CHARTS.has(chartId)) {
        newVisibleCharts.add(chartId);
      }
    });

    set({ visibleCharts: newVisibleCharts });
    saveVisibleCharts(conversationId, orgId, newVisibleCharts);
  },

  reset: () => {
    set(initialState);
  },
}));

export function useChartVisibility(chartId: string) {
  const isHidden = useInsightsStore((state) =>
    state.isInitialized ? !state.visibleCharts.has(chartId) : false
  );
  const hideChart = useInsightsStore((state) => state.hideChart);
  const showChart = useInsightsStore((state) => state.showChart);

  return {
    isHidden,
    remove: () => hideChart(chartId),
    restore: () => showChart(chartId),
  };
}
