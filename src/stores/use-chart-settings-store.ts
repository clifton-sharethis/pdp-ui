import {
  useInsightsStore,
  type ChartSettings,
} from "@/stores/use-insights-store";

export type { ChartSettings };

/**
 * Hook for individual chart tiles to read saved settings and update draft.
 */
export function useChartSettings(
  _conversationId: string | undefined,
  chartId: string
) {
  const savedSettings = useInsightsStore(
    (state) => state.chartSettings[chartId]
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
