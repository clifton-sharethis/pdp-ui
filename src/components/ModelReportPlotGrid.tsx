import { ParentSize } from "@visx/responsive";
import { Loader2 } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";

import Card from "@/components/Card";
import { API } from "@/lib/services/api";

const PLOTS = [
  { key: "auc", label: "Receiver Operating Characteristic (ROC)" },
  { key: "calibration", label: "Calibration Plot" },
  { key: "gain", label: "Gain Chart" },
  { key: "probability_by_label_box", label: "Probability by Label" },
  { key: "feature_importance", label: "Feature Importance" },
] as const;

type PlotState = {
  url: string | null;
  loading: boolean;
  error: string | null;
};

const initialPlotStates = (): PlotState[] =>
  PLOTS.map(() => ({ url: null, loading: true, error: null }));

interface ModelReportPlotGridProps {
  datasetId: string;
  seedId: string;
  isExpanded: boolean;
}

export const ModelReportPlotGrid = memo(function ModelReportPlotGrid({
  datasetId,
  seedId,
  isExpanded,
}: ModelReportPlotGridProps) {
  const [plots, setPlots] = useState<PlotState[]>(initialPlotStates);
  const blobUrlsRef = useRef<(string | null)[]>(PLOTS.map(() => null));
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isExpanded) return;

    // Reset state for fresh fetch
    setPlots(initialPlotStates());
    abortRef.current = new AbortController();

    PLOTS.forEach((plot, idx) => {
      API.downloadModelPlotSvg(datasetId, seedId, plot.key)
        .then(({ blob }) => {
          if (abortRef.current?.signal.aborted) return;
          const url = URL.createObjectURL(blob);
          blobUrlsRef.current[idx] = url;
          setPlots((prev) => {
            const next = [...prev];
            next[idx] = { url, loading: false, error: null };
            return next;
          });
        })
        .catch((e) => {
          if (abortRef.current?.signal.aborted) return;
          setPlots((prev) => {
            const next = [...prev];
            next[idx] = {
              url: null,
              loading: false,
              error: (e as Error).message || "Failed to load",
            };
            return next;
          });
        });
    });

    const urls = blobUrlsRef.current;
    return () => {
      abortRef.current?.abort();
      // Revoke all blob URLs on cleanup
      for (let i = 0; i < urls.length; i++) {
        if (urls[i]) {
          URL.revokeObjectURL(urls[i]!);
          urls[i] = null;
        }
      }
    };
  }, [isExpanded, datasetId, seedId]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-4">
      {PLOTS.map((plot, idx) => (
        <Card
          key={plot.key}
          variant="outer"
          label={plot.label}
          className="min-h-[300px] overflow-hidden"
          contentClassName="flex-1 flex items-center justify-center overflow-hidden p-2 px-2"
        >
          {plots[idx].loading ? (
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          ) : plots[idx].error ? (
            <p className="text-sm text-red-500">{plots[idx].error}</p>
          ) : (
            <ParentSize>
              {({ width, height }) =>
                width < 10 ? null : (
                  <img
                    src={plots[idx].url!}
                    alt={plot.label}
                    width={width}
                    height={height}
                    className="object-contain"
                  />
                )
              }
            </ParentSize>
          )}
        </Card>
      ))}
    </div>
  );
});
