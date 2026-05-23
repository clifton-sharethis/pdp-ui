import debouncePromise from "debounce-promise";

import {
  CHART_VALUE_MAP,
  VALUE_TO_CHART_MAP,
  IMPLEMENTED_CHARTS,
} from "@/features/insights/chart-configs";
import { queryClient } from "@/lib/queryClient";
import { API } from "@/lib/services/api";
import { create } from "@/lib/zustand-wrappers";
import { ContextualSimilarityModel } from "@/models/ContextualSimilarityModel";
import { Conversation } from "@/models/Conversation";

export type ChartSettings = {
  selectedKeys?: string[];
  metric?: string;
  title?: string;
  description?: string;
  interval?: string;
  viewMode?: string;
  sortBy?: string;
  sortDir?: string;
};

export type InsightEntry = {
  value: string;
  metric?: string;
  viewMode?: string;
  sortBy?: string;
  sortDir?: string;
  title?: string;
  description?: string;
  interval?: string;
  selectedKeys?: string[];
};

type InsightsState = {
  conversationId: string | null;
  orgId: string | null;
  visibleCharts: Set<string>;
  /** Per-chart settings loaded from the backend */
  chartSettings: Record<string, ChartSettings>;
  /** Draft settings updated by chart tiles (not yet saved) */
  draftSettings: Record<string, ChartSettings>;
  isInitialized: boolean;
  /** When non-null, chart settings are scoped to a CSM model and persisted on the backend. */
  csmModelId: string | null;
  csmOrgId: string | null;
  csmChartSettings: Record<string, ChartSettings>;
  csmVisibleCharts: Set<string>;

  // Actions
  initFromConversation: (
    conversation: Conversation,
    orgId: string,
    orgDefaultCharts?: string[]
  ) => void;
  initFromModel: (
    modelId: string,
    model: ContextualSimilarityModel,
    orgId: string,
    csmChartIds: string[]
  ) => void;
  clearModelScope: () => void;
  isChartHidden: (chartId: string) => boolean;
  hideChart: (chartId: string) => void;
  showChart: (chartId: string) => void;
  applyBulkChanges: (visibility: Record<string, boolean>) => void;
  getChartSettings: (chartId: string) => ChartSettings | undefined;
  updateDraftSettings: (
    chartId: string,
    settings: Partial<ChartSettings>
  ) => void;
  saveChartSettings: () => void;
  isDirty: () => boolean;
  clearDraftSettings: () => void;
  reset: () => void;
};

const debouncedSaveInsights = debouncePromise(
  async (
    conversationId: string,
    insights: InsightEntry[],
    orgId?: string
  ) => {
    return API.saveConversationInsights(conversationId, insights, orgId);
  },
  2000
);

function chartSettingsToInsightEntry(
  chartId: string,
  settings?: ChartSettings
): InsightEntry {
  const value = CHART_VALUE_MAP[chartId];
  if (!value) return { value: chartId };

  const entry: InsightEntry = { value };
  if (!settings) return entry;

  if (settings.metric) {
    // Map frontend metric names to backend names
    const metricMap: Record<string, string> = {
      total: "users",
      percentage: "percent",
      overindex: "overindex",
    };
    entry.metric = metricMap[settings.metric] ?? settings.metric;
  }
  if (settings.title) entry.title = settings.title;
  if (settings.description) entry.description = settings.description;
  if (settings.interval) entry.interval = settings.interval;
  if (settings.selectedKeys && settings.selectedKeys.length > 0) {
    entry.selectedKeys = settings.selectedKeys;
  }
  if (settings.viewMode) {
    // Demographics viewMode maps to metric on backend
    const metricMap: Record<string, string> = {
      total: "users",
      percentage: "percent",
      overindex: "overindex",
    };
    if (!settings.metric) {
      entry.metric = metricMap[settings.viewMode] ?? settings.viewMode;
    }
  }
  if (settings.sortBy) {
    const sortByMap: Record<string, string> = {
      total: "users",
      percentage: "percent",
      overindex: "overindex",
      name: "label",
    };
    entry.sortBy = sortByMap[settings.sortBy] ?? settings.sortBy;
  }
  if (settings.sortDir) {
    entry.sortDir = settings.sortDir === "-1" ? "desc" : "asc";
  }

  return entry;
}

function insightEntryToChartSettings(entry: InsightEntry): ChartSettings {
  const settings: ChartSettings = {};

  if (entry.metric) {
    const metricMap: Record<string, string> = {
      users: "total",
      percent: "percentage",
      overindex: "overindex",
    };
    settings.metric = metricMap[entry.metric] ?? entry.metric;
    settings.viewMode = settings.metric; // For demographics tiles
  }
  if (entry.title) settings.title = entry.title;
  if (entry.description) settings.description = entry.description;
  if (entry.interval) settings.interval = entry.interval;
  if (entry.selectedKeys && entry.selectedKeys.length > 0) {
    settings.selectedKeys = entry.selectedKeys;
  }
  if (entry.sortBy) {
    const sortByMap: Record<string, string> = {
      users: "total",
      percent: "percentage",
      overindex: "overindex",
      label: "name",
    };
    settings.sortBy = sortByMap[entry.sortBy] ?? entry.sortBy;
  }
  if (entry.sortDir) {
    settings.sortDir = entry.sortDir === "desc" ? "-1" : "1";
  }

  return settings;
}

function buildInsightsPayload(
  visibleCharts: Set<string>,
  settings: Record<string, ChartSettings>
): InsightEntry[] {
  return Array.from(visibleCharts)
    .map((id) => CHART_VALUE_MAP[id])
    .filter(Boolean)
    .map((value) => {
      // Find chartId for this value
      const chartId = VALUE_TO_CHART_MAP[value];
      return chartSettingsToInsightEntry(chartId, settings[chartId]);
    });
}

function saveInsights(
  conversationId: string | null,
  orgId: string | null,
  visibleCharts: Set<string>,
  settings: Record<string, ChartSettings>
) {
  if (!conversationId) return;
  const insights = buildInsightsPayload(visibleCharts, settings);
  debouncedSaveInsights(conversationId, insights, orgId ?? undefined);
}

const debouncedSaveCsmInsights = debouncePromise(
  async (modelId: string, insights: InsightEntry[], orgId?: string) => {
    return API.saveCsmModelInsights(modelId, insights, orgId);
  },
  2000
);

function saveCsmInsights(
  modelId: string | null,
  orgId: string | null,
  visibleCharts: Set<string>,
  settings: Record<string, ChartSettings>
) {
  if (!modelId) return;
  const insights = buildInsightsPayload(visibleCharts, settings);
  // Optimistically seed the cached model so a remount (e.g. Back to grid)
  // re-hydrates from the just-saved array instead of the pre-save snapshot.
  if (orgId) {
    queryClient.setQueryData<ContextualSimilarityModel | undefined>(
      ["contextualSimilarityModel", modelId],
      (old) =>
        old
          ? { ...old, insights: { ...(old.insights ?? {}), [orgId]: insights } }
          : old
    );
  }
  debouncedSaveCsmInsights(modelId, insights, orgId ?? undefined);
}

const initialState = {
  conversationId: null as string | null,
  orgId: null as string | null,
  visibleCharts: new Set<string>(),
  chartSettings: {} as Record<string, ChartSettings>,
  draftSettings: {} as Record<string, ChartSettings>,
  isInitialized: false,
  csmModelId: null as string | null,
  csmOrgId: null as string | null,
  csmChartSettings: {} as Record<string, ChartSettings>,
  csmVisibleCharts: new Set<string>(),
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
    const chartSettings: Record<string, ChartSettings> = {};

    if (savedInsights && savedInsights.length > 0) {
      // Convert saved values to chart IDs and extract settings
      visibleCharts = new Set(
        savedInsights
          .map((insight) => {
            const chartId = VALUE_TO_CHART_MAP[insight.value];
            if (chartId) {
              const settings = insightEntryToChartSettings(insight);
              if (Object.keys(settings).length > 0) {
                chartSettings[chartId] = settings;
              }
            }
            return chartId;
          })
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
      chartSettings,
      draftSettings: {},
      isInitialized: true,
    });
  },

  initFromModel: (
    modelId: string,
    model: ContextualSimilarityModel,
    orgId: string,
    csmChartIds: string[]
  ) => {
    const { csmModelId, csmOrgId } = get();
    if (csmModelId === modelId && csmOrgId === orgId) return;
    const savedInsights = model.insights?.[orgId];

    let csmVisibleCharts: Set<string>;
    const csmChartSettings: Record<string, ChartSettings> = {};

    if (savedInsights && savedInsights.length > 0) {
      csmVisibleCharts = new Set(
        savedInsights
          .map((entry) => {
            const chartId = VALUE_TO_CHART_MAP[entry.value];
            if (chartId) {
              const settings = insightEntryToChartSettings(entry);
              if (Object.keys(settings).length > 0) {
                csmChartSettings[chartId] = settings;
              }
            }
            return chartId;
          })
          .filter(Boolean)
      );
    } else {
      csmVisibleCharts = new Set(csmChartIds);
    }

    set({
      csmModelId: modelId,
      csmOrgId: orgId,
      csmVisibleCharts,
      csmChartSettings,
      draftSettings: {},
    });
  },

  clearModelScope: () => {
    set({
      csmModelId: null,
      csmOrgId: null,
      csmVisibleCharts: new Set(),
      csmChartSettings: {},
      draftSettings: {},
    });
  },

  isChartHidden: (chartId: string) => {
    const { csmModelId, csmVisibleCharts, visibleCharts } = get();
    if (csmModelId) return !csmVisibleCharts.has(chartId);
    return !visibleCharts.has(chartId);
  },

  hideChart: (chartId: string) => {
    const state = get();
    if (state.csmModelId) {
      const next = new Set(state.csmVisibleCharts);
      next.delete(chartId);
      set({ csmVisibleCharts: next });
      saveCsmInsights(
        state.csmModelId,
        state.csmOrgId,
        next,
        state.csmChartSettings
      );
      return;
    }
    const next = new Set(state.visibleCharts);
    next.delete(chartId);
    set({ visibleCharts: next });
    saveInsights(state.conversationId, state.orgId, next, state.chartSettings);
  },

  showChart: (chartId: string) => {
    const state = get();
    if (state.csmModelId) {
      const next = new Set(state.csmVisibleCharts);
      next.add(chartId);
      set({ csmVisibleCharts: next });
      saveCsmInsights(
        state.csmModelId,
        state.csmOrgId,
        next,
        state.csmChartSettings
      );
      return;
    }
    const next = new Set(state.visibleCharts);
    next.add(chartId);
    set({ visibleCharts: next });
    saveInsights(state.conversationId, state.orgId, next, state.chartSettings);
  },

  applyBulkChanges: (visibility: Record<string, boolean>) => {
    const state = get();
    const next = new Set<string>();
    Object.entries(visibility).forEach(([chartId, isVisible]) => {
      if (isVisible && IMPLEMENTED_CHARTS.has(chartId)) {
        next.add(chartId);
      }
    });

    if (state.csmModelId) {
      set({ csmVisibleCharts: next });
      saveCsmInsights(
        state.csmModelId,
        state.csmOrgId,
        next,
        state.csmChartSettings
      );
      return;
    }
    set({ visibleCharts: next });
    saveInsights(state.conversationId, state.orgId, next, state.chartSettings);
  },

  getChartSettings: (chartId: string) => {
    return get().chartSettings[chartId];
  },

  updateDraftSettings: (chartId: string, settings: Partial<ChartSettings>) => {
    set((state) => ({
      draftSettings: {
        ...state.draftSettings,
        [chartId]: { ...state.draftSettings[chartId], ...settings },
      },
    }));
  },

  saveChartSettings: () => {
    const {
      csmModelId,
      csmOrgId,
      csmVisibleCharts,
      draftSettings,
      csmChartSettings,
      chartSettings,
      visibleCharts,
      conversationId,
      orgId,
    } = get();

    if (csmModelId) {
      const merged = { ...csmChartSettings };
      for (const [chartId, settings] of Object.entries(draftSettings)) {
        merged[chartId] = { ...merged[chartId], ...settings };
      }
      set({ csmChartSettings: merged, draftSettings: {} });
      saveCsmInsights(csmModelId, csmOrgId, csmVisibleCharts, merged);
      return;
    }

    const merged = { ...chartSettings };
    for (const [chartId, settings] of Object.entries(draftSettings)) {
      merged[chartId] = { ...merged[chartId], ...settings };
    }
    set({ chartSettings: merged, draftSettings: {} });
    saveInsights(conversationId, orgId, visibleCharts, merged);
  },

  isDirty: () => {
    const { draftSettings } = get();
    return Object.keys(draftSettings).length > 0;
  },

  clearDraftSettings: () => {
    set({ draftSettings: {} });
  },

  reset: () => {
    set(initialState);
  },
}));

const noop = () => {};

// Per-tile visibility hook for the Conversation custom-insights grid only.
// CSM tiles opt out via `useConversationStoreForVisibility: false` and drive
// removals through `onRemoveFromLayout` → `hideChart` directly, so this hook
// deliberately reads only `visibleCharts` (conversation scope).
export function useChartVisibility(
  chartId: string,
  options?: { useConversationStore?: boolean }
) {
  const useConversationStore = options?.useConversationStore !== false;

  const isHiddenFromConversationStore = useInsightsStore((state) =>
    state.isInitialized ? !state.visibleCharts.has(chartId) : true
  );
  const hideChart = useInsightsStore((state) => state.hideChart);
  const showChart = useInsightsStore((state) => state.showChart);

  if (!useConversationStore) {
    return {
      isHidden: false,
      remove: noop,
      restore: noop,
    };
  }

  return {
    isHidden: isHiddenFromConversationStore,
    remove: () => hideChart(chartId),
    restore: () => showChart(chartId),
  };
}
