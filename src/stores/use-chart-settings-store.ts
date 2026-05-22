import {
  useInsightsStore,
  type ChartSettings,
} from "@/stores/use-insights-store";

export type { ChartSettings };

/**
 * Hook for individual chart tiles to read saved settings and update draft.
 * When the store is scoped to a CSM model, settings come from the per-model
 * localStorage bucket instead of the conversation-scoped bucket.
 */
export function useChartSettings(
  _conversationId: string | undefined,
  chartId: string
) {
  const savedSettings = useInsightsStore((state) =>
    state.csmModelId
      ? state.csmChartSettings[chartId]
      : state.chartSettings[chartId]
  );
  const updateDraftSettings = useInsightsStore(
    (state) => state.updateDraftSettings
  );

  const update = (settings: Partial<ChartSettings>) => {
    updateDraftSettings(chartId, settings);
  };

  return { savedSettings, update };
}

export { useInsightsStore as useChartSettingsStore };
