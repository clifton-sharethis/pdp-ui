import debouncePromise from "debounce-promise";

import { API } from "@/lib/services/api";
import { create } from "@/lib/zustand-wrappers";
import { Conversation } from "@/models/Conversation";
import {
  CHART_VALUE_MAP,
  VALUE_TO_CHART_MAP,
  IMPLEMENTED_CHARTS,
} from "@/features/insights/chart-configs";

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
  /** When non-null, chart settings are scoped to a CSM model and persisted in localStorage. */
  csmModelId: string | null;
  csmChartSettings: Record<string, ChartSettings>;

  // Actions
  initFromConversation: (
    conversation: Conversation,
    orgId: string,
    orgDefaultCharts?: string[]
  ) => void;
  initFromModel: (modelId: string) => void;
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

const initialState = {
  conversationId: null as string | null,
  orgId: null as string | null,
  visibleCharts: new Set<string>(),
  chartSettings: {} as Record<string, ChartSettings>,
  draftSettings: {} as Record<string, ChartSettings>,
  isInitialized: false,
  csmModelId: null as string | null,
  csmChartSettings: {} as Record<string, ChartSettings>,
};

const csmSettingsStorageKey = (modelId: string) =>
  `csm-insights-settings::${modelId}`;

function readCsmSettingsFromStorage(
  modelId: string
): Record<string, ChartSettings> {
  try {
    const raw = localStorage.getItem(csmSettingsStorageKey(modelId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeCsmSettingsToStorage(
  modelId: string,
  settings: Record<string, ChartSettings>
) {
  try {
    localStorage.setItem(
      csmSettingsStorageKey(modelId),
      JSON.stringify(settings)
    );
  } catch {
    // Storage may be full or disabled — silently ignore.
  }
}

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

  initFromModel: (modelId: string) => {
    const { csmModelId } = get();
    if (csmModelId === modelId) return;
    set({
      csmModelId: modelId,
      csmChartSettings: readCsmSettingsFromStorage(modelId),
    });
  },

  clearModelScope: () => {
    set({ csmModelId: null, csmChartSettings: {} });
  },

  isChartHidden: (chartId: string) => {
    const { visibleCharts } = get();
    return !visibleCharts.has(chartId);
  },

  hideChart: (chartId: string) => {
    const { visibleCharts, conversationId, orgId, chartSettings } = get();
    const newVisibleCharts = new Set(visibleCharts);
    newVisibleCharts.delete(chartId);

    set({ visibleCharts: newVisibleCharts });
    saveInsights(conversationId, orgId, newVisibleCharts, chartSettings);
  },

  showChart: (chartId: string) => {
    const { visibleCharts, conversationId, orgId, chartSettings } = get();
    const newVisibleCharts = new Set(visibleCharts);
    newVisibleCharts.add(chartId);

    set({ visibleCharts: newVisibleCharts });
    saveInsights(conversationId, orgId, newVisibleCharts, chartSettings);
  },

  applyBulkChanges: (visibility: Record<string, boolean>) => {
    const { conversationId, orgId, chartSettings } = get();
    const newVisibleCharts = new Set<string>();

    Object.entries(visibility).forEach(([chartId, isVisible]) => {
      if (isVisible && IMPLEMENTED_CHARTS.has(chartId)) {
        newVisibleCharts.add(chartId);
      }
    });

    set({ visibleCharts: newVisibleCharts });
    saveInsights(conversationId, orgId, newVisibleCharts, chartSettings);
  },

  getChartSettings: (chartId: string) => {
    return get().chartSettings[chartId];
  },

  updateDraftSettings: (chartId: string, settings: Partial<ChartSettings>) => {
    const { csmModelId } = get();
    if (csmModelId) {
      set((state) => {
        const merged = {
          ...state.csmChartSettings,
          [chartId]: { ...state.csmChartSettings[chartId], ...settings },
        };
        writeCsmSettingsToStorage(csmModelId, merged);
        return { csmChartSettings: merged };
      });
      return;
    }
    set((state) => ({
      draftSettings: {
        ...state.draftSettings,
        [chartId]: { ...state.draftSettings[chartId], ...settings },
      },
    }));
  },

  saveChartSettings: () => {
    const { draftSettings, chartSettings, visibleCharts, conversationId, orgId } =
      get();
    // Merge draft into saved settings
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
