import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { API } from "@/lib/services/api";

import Modal from "./Modal";

const PLOTS = [
  { key: "auc", label: "AUC Curve" },
  { key: "calibration", label: "Calibration Plot" },
  { key: "gain", label: "Gain Chart" },
  { key: "probability_by_label_box", label: "Probability by Label" },
] as const;

type PlotState = {
  url: string | null;
  loading: boolean;
  error: string | null;
};

interface ModelReportPlotsModalProps {
  open: boolean;
  onClose: () => void;
  datasetId: string;
  seedId: string;
  seedName: string;
}

const ModelReportPlotsModal: React.FC<ModelReportPlotsModalProps> = ({
  open,
  onClose,
  datasetId,
  seedId,
  seedName,
}) => {
  const [plots, setPlots] = useState<Record<string, PlotState>>({});
  const blobUrlsRef = useRef<string[]>([]);

  const fetchPlots = useCallback(async () => {
    // Clean up previous blob URLs
    blobUrlsRef.current.forEach(URL.revokeObjectURL);
    blobUrlsRef.current = [];

    // Initialize loading state
    const initial: Record<string, PlotState> = {};
    for (const p of PLOTS) {
      initial[p.key] = { url: null, loading: true, error: null };
    }
    setPlots(initial);

    // Fetch all plots in parallel
    await Promise.allSettled(
      PLOTS.map(async (p) => {
        try {
          const { blob } = await API.downloadModelPlotSvg(
            datasetId,
            seedId,
            p.key
          );
          const url = URL.createObjectURL(blob);
          blobUrlsRef.current.push(url);
          setPlots((prev) => ({
            ...prev,
            [p.key]: { url, loading: false, error: null },
          }));
        } catch (e) {
          setPlots((prev) => ({
            ...prev,
            [p.key]: {
              url: null,
              loading: false,
              error: (e as Error).message || "Failed to load",
            },
          }));
        }
      })
    );
  }, [datasetId, seedId]);

  useEffect(() => {
    if (open && seedId) {
      fetchPlots();
    }
    return () => {
      blobUrlsRef.current.forEach(URL.revokeObjectURL);
      blobUrlsRef.current = [];
    };
  }, [open, seedId, fetchPlots]);

  return (
    <Modal
      open={open}
      onOpenChange={(v) => !v && onClose()}
      title={`Model Report Plots — ${seedName}`}
      wrapperClassName="max-w-6xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {PLOTS.map((p) => {
          const state = plots[p.key];
          return (
            <div key={p.key} className="space-y-2">
              <h3 className="text-sm font-medium text-gray-700">{p.label}</h3>
              <div className="border rounded-lg bg-white min-h-[300px] flex items-center justify-center">
                {!state || state.loading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                ) : state.error ? (
                  <p className="text-sm text-red-500">{state.error}</p>
                ) : (
                  <img
                    src={state.url!}
                    alt={p.label}
                    className="w-full h-auto"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
};

export default ModelReportPlotsModal;
