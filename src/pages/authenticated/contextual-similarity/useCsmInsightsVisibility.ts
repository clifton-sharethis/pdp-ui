import { IMPLEMENTED_CHARTS } from "@/features/insights/chart-configs";
import { useCallback, useEffect, useState } from "react";

const storageKey = (modelId: string) => `csm-insights-visibility::${modelId}`;

function loadFromStorage(
  modelId: string,
  availableChartIds: string[]
): Record<string, boolean> {
  const defaults = () =>
    Object.fromEntries(availableChartIds.map((id) => [id, true]));
  try {
    const raw = localStorage.getItem(storageKey(modelId));
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, boolean>;
      const out = { ...defaults(), ...parsed };
      for (const id of availableChartIds) {
        if (out[id] === undefined && IMPLEMENTED_CHARTS.has(id)) {
          out[id] = true;
        }
      }
      return out;
    }
  } catch {
    // ignore
  }
  return defaults();
}

export function useCsmInsightsVisibility(
  modelId: string | undefined,
  availableChartIds: string[]
) {
  const [visibility, setVisibility] = useState<Record<string, boolean>>({});
  const listKey = [...availableChartIds].sort().join("\0");

  useEffect(() => {
    if (!modelId) return;
    setVisibility(loadFromStorage(modelId, availableChartIds));
  }, [modelId, listKey]);

  const isChartHidden = useCallback(
    (chartId: string) => visibility[chartId] === false,
    [visibility]
  );

  const applyBulkChanges = useCallback(
    (next: Record<string, boolean>) => {
      if (!modelId) return;
      setVisibility((prev) => {
        const merged = { ...prev, ...next };
        try {
          localStorage.setItem(storageKey(modelId), JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      });
    },
    [modelId]
  );

  const hideChart = useCallback(
    (chartId: string) => {
      applyBulkChanges({ [chartId]: false });
    },
    [applyBulkChanges]
  );

  return { isChartHidden, applyBulkChanges, hideChart };
}
