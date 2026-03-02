import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { API } from "@/lib/services/api";

import Modal from "./Modal";
import { SimpleTabs, type SimpleTabOption } from "./SimpleTabs";

const PLOTS = [
  { key: "auc", label: "Receiver Operating Characteristic (ROC)" },
  { key: "calibration", label: "Calibration Plot" },
  { key: "gain", label: "Gain Chart" },
  { key: "probability_by_label_box", label: "Probability by Label" },
  { key: "feature_importance", label: "Feature Importance" },
] as const;

type PlotKey = (typeof PLOTS)[number]["key"];

const TAB_OPTIONS: SimpleTabOption<PlotKey>[] = PLOTS.map((p) => ({
  value: p.key,
  label: p.label,
}));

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
  const [activeTab, setActiveTab] = useState<PlotKey>(PLOTS[0].key);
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

  const activeState = plots[activeTab];
  const activeLabel =
    PLOTS.find((p) => p.key === activeTab)?.label ?? activeTab;

  return (
    <Modal
      open={open}
      onOpenChange={(v) => !v && onClose()}
      title={`Model Report Plots — ${seedName}`}
      wrapperClassName="max-w-6xl"
      contentClassName="overflow-y-hidden flex flex-col overscroll-contain"
    >
      <SimpleTabs
        options={TAB_OPTIONS}
        active={activeTab}
        onClick={setActiveTab}
      />
      <div className="border rounded-lg bg-white min-h-0 flex-1 flex items-center justify-center">
        {!activeState || activeState.loading ? (
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        ) : activeState.error ? (
          <p className="text-sm text-red-500">{activeState.error}</p>
        ) : (
          <img src={activeState.url!} alt={activeLabel} className="max-w-full max-h-full object-contain" />
        )}
      </div>
    </Modal>
  );
};

export default ModelReportPlotsModal;
