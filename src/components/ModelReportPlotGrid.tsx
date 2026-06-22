import { ParentSize } from "@visx/responsive";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import React, { memo, useEffect, useRef, useState } from "react";

import Card from "@/components/Card";
import { CalibrationChart } from "@/components/ModelReport/charts/CalibrationChart";
import { FeatureImportanceChart } from "@/components/ModelReport/charts/FeatureImportanceChart";
import { GainChart } from "@/components/ModelReport/charts/GainChart";
import { ProbabilityByLabelChart } from "@/components/ModelReport/charts/ProbabilityByLabelChart";
import { RocCurveChart } from "@/components/ModelReport/charts/RocCurveChart";
import { useModelReportData } from "@/components/ModelReport/useModelReportData";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";

interface ModelReportPlotGridProps {
  datasetId: string;
  seedId: string;
  isExpanded: boolean;
}

// ---------------------------------------------------------------------------
// TEMPORARY: side-by-side comparison toggle between the legacy server-rendered
// SVG plots and the new native visx charts. Remove this toggle (and the
// `ModelReportSvgGrid` subcomponent below) once the visx charts are signed off.
// ---------------------------------------------------------------------------

type PlotMode = "visx" | "svg";
const PLOT_MODE_STORAGE_KEY = "modelReportPlotMode";

export const ModelReportPlotGrid = memo(function ModelReportPlotGrid({
  datasetId,
  seedId,
  isExpanded,
}: ModelReportPlotGridProps) {
  const [mode, setMode] = useState<PlotMode>(() => {
    const stored = localStorage.getItem(PLOT_MODE_STORAGE_KEY);
    return stored === "svg" ? "svg" : "visx";
  });

  const queryClient = useQueryClient();

  const updateMode = (next: PlotMode) => {
    if (mode === "visx" && next === "svg") {
      // Clear the visx chart cache so switching back to visx always shows loading
      [
        "modelReportEvalDict",
        "modelReportGain",
        "modelReportPredictions",
        "modelReportFeatureImportance",
      ].forEach((key) =>
        queryClient.removeQueries({ queryKey: [key, datasetId, seedId] })
      );
    }
    setMode(next);
    localStorage.setItem(PLOT_MODE_STORAGE_KEY, next);
  };

  return (
    <div className="flex flex-col">
      {/* TEMPORARY comparison toggle */}
      <div className="flex items-center gap-2 px-4 pt-4">
        <span className="text-xs font-medium text-gray-500">Plot mode:</span>
        <div className="inline-flex overflow-hidden rounded-md border border-gray-300">
          {(["visx", "svg"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => updateMode(value)}
              className={cn(
                "px-3 py-1 text-xs font-medium transition-colors",
                mode === value
                  ? "bg-royal-light text-white"
                  : "bg-white text-gray-600 hover:bg-gray-50"
              )}
            >
              {value === "visx" ? "New (visx)" : "Legacy (SVG)"}
            </button>
          ))}
        </div>
      </div>

      {mode === "svg" ? (
        <ModelReportSvgGrid
          datasetId={datasetId}
          seedId={seedId}
          isExpanded={isExpanded}
        />
      ) : (
        <ModelReportVisxGrid
          datasetId={datasetId}
          seedId={seedId}
          isExpanded={isExpanded}
        />
      )}
    </div>
  );
});

function ChartSkeleton({ error }: { error?: string | null }) {
  if (error) return <p className="text-sm text-red-500">{error}</p>;
  return <Loader2 className="h-8 w-8 animate-spin text-royal" />;
}

function ModelReportVisxGrid({
  datasetId,
  seedId,
  isExpanded,
}: ModelReportPlotGridProps) {
  const {
    evalDict,
    evalDictLoading,
    evalDictError,
    gain,
    gainLoading,
    gainError,
    predictions,
    predictionsLoading,
    predictionsError,
    featureImportance,
    featureImportanceLoading,
    featureImportanceError,
  } = useModelReportData({
    datasetId,
    seedId,
    enabled: isExpanded,
  });

  const plots: {
    key: string;
    label: string;
    loading: boolean;
    error: string | null;
    node: React.ReactNode;
  }[] = [
    {
      key: "auc",
      label: "Receiver Operating Characteristic (ROC)",
      loading: evalDictLoading,
      error: evalDictError,
      node: evalDict ? <RocCurveChart evalDict={evalDict} /> : null,
    },
    {
      key: "calibration",
      label: "Calibration Plot",
      loading: gainLoading,
      error: gainError,
      node: gain ? <CalibrationChart gain={gain} /> : null,
    },
    {
      key: "gain",
      label: "Gain Chart",
      loading: gainLoading,
      error: gainError,
      node: gain ? <GainChart gain={gain} /> : null,
    },
    {
      key: "probability_by_label_box",
      label: "Prediction Probability Distribution by Label",
      loading: predictionsLoading,
      error: predictionsError,
      node: predictions ? (
        <ProbabilityByLabelChart predictions={predictions} />
      ) : null,
    },
    {
      key: "feature_importance",
      label: evalDict?.featureImportance?.title ?? "Feature Importance",
      loading: featureImportanceLoading || evalDictLoading,
      error: featureImportanceError ?? evalDictError,
      node:
        featureImportance && evalDict ? (
          <FeatureImportanceChart
            data={featureImportance}
            xLabel={
              evalDict.featureImportance?.xlabel ?? "Importance Score"
            }
          />
        ) : null,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-4">
      {plots.map((plot) => (
        <Card
          key={plot.key}
          variant="outer"
          label={plot.label}
          className="aspect-square overflow-hidden"
          contentClassName="flex-1 flex items-center justify-center overflow-hidden p-2 px-2"
        >
          {plot.loading || (!plot.node && !plot.error) ? (
            <ChartSkeleton />
          ) : plot.error ? (
            <ChartSkeleton error={plot.error} />
          ) : (
            plot.node
          )}
        </Card>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// TEMPORARY: legacy SVG grid (server-rendered plots via API.downloadModelPlotSvg).
// Kept only to compare against the new visx charts. Remove with the toggle above.
// ---------------------------------------------------------------------------

const SVG_PLOTS = [
  { key: "auc", label: "Receiver Operating Characteristic (ROC)" },
  { key: "calibration", label: "Calibration Plot" },
  { key: "gain", label: "Gain Chart" },
  { key: "probability_by_label_box", label: "Probability by Label" },
  { key: "feature_importance", label: "Feature Importance" },
] as const;

type SvgPlotState = {
  url: string | null;
  loading: boolean;
  error: string | null;
};

const initialSvgPlotStates = (): SvgPlotState[] =>
  SVG_PLOTS.map(() => ({ url: null, loading: true, error: null }));

function ModelReportSvgGrid({
  datasetId,
  seedId,
  isExpanded,
}: ModelReportPlotGridProps) {
  const [plots, setPlots] = useState<SvgPlotState[]>(initialSvgPlotStates);
  const blobUrlsRef = useRef<(string | null)[]>(SVG_PLOTS.map(() => null));
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isExpanded) return;

    // Reset state for fresh fetch
    setPlots(initialSvgPlotStates());
    abortRef.current = new AbortController();

    SVG_PLOTS.forEach((plot, idx) => {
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
      {SVG_PLOTS.map((plot, idx) => (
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
}
