import { createContext, useContext } from "react";

/**
 * The chart "download" actions we record analytics for. These map to event
 * names in {@link useInsightsDownloadTracker}; the values are intentionally
 * generic so the shared chart atoms stay decoupled from any one feature.
 */
export type ChartDownloadAction = "png" | "csv" | "pptx";

export type TrackChartDownload = (action: ChartDownloadAction) => void;

/**
 * Optional tracker for chart download actions. Shared chart atoms (PNG/CSV
 * buttons in `Graph`) read this and fire when a provider is present; outside a
 * provider (e.g. the assistant chat) the hook returns `undefined` and tracking
 * is a no-op. A page opts in by wrapping its tree in the provider.
 */
const ChartDownloadTrackingContext = createContext<
  TrackChartDownload | undefined
>(undefined);

export const useChartDownloadTracking = () =>
  useContext(ChartDownloadTrackingContext);

export const ChartDownloadTrackingProvider =
  ChartDownloadTrackingContext.Provider;
