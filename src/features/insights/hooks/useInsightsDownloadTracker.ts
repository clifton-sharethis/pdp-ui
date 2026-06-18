import { useCallback } from "react";

import {
  ChartDownloadAction,
  TrackChartDownload,
} from "@/contexts/ChartDownloadTracking";
import { useTrackPageView } from "@/features/insights/hooks/useTrackPageView";

/** The single source of truth mapping a download action to its event name. */
const EVENT_NAMES: Record<ChartDownloadAction, string> = {
  png: "insights-png-download",
  csv: "insights-csv-download",
  pptx: "insights-pptx-download",
};

/**
 * Returns a stable tracker that records insights download actions (PNG/CSV/
 * PPTX) against the given conversation. Used both as the
 * {@link ChartDownloadTrackingProvider} value (so every chart tile's PNG/CSV
 * buttons are tracked without per-tile wiring) and directly for the PPTX export
 * button. Tracking is fire-and-forget; see {@link useTrackPageView}.
 */
export const useInsightsDownloadTracker = (
  conversationId?: string
): TrackChartDownload => {
  const trackEvent = useTrackPageView();

  return useCallback(
    (action) =>
      trackEvent({ eventName: EVENT_NAMES[action], conversationId }),
    [trackEvent, conversationId]
  );
};
