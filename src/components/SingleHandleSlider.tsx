import React, { useCallback, useMemo } from "react";
import Slider from "@/components/Slider";

type LabelsProp = string[] | ((index: number) => React.ReactNode);

export type SingleHandleSliderProps = {
  value: number; // controlled value in [0, 1]
  onChange: (value: number) => void; // called during drag/click with clamped [0,1]
  subdivisions?: number; // used only for labels layout; no snapping
  labels?: LabelsProp; // optional custom labels; defaults to percentages at centers
  className?: string;
};

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

const DEFAULT_SUBDIVISIONS = 10;

export const SingleHandleSlider: React.FC<SingleHandleSliderProps> = ({
  value,
  onChange,
  subdivisions = DEFAULT_SUBDIVISIONS,
  labels,
  className,
}) => {
  const total = Math.max(2, Math.floor(subdivisions));

  const handleValueChange = useCallback(
    (vals: number[]) => onChange(clamp01(vals[0] ?? 0)),
    [onChange]
  );

  // Use boundary ticks (including 0% and 100%) for clearer labeling
  const tickCount = total + 1;
  const ticks = useMemo(
    () => Array.from({ length: tickCount }, (_, i) => i),
    [tickCount]
  );

  const renderLabel = useCallback(
    (i: number) => {
      if (labels) {
        if (Array.isArray(labels)) return labels[i] ?? null;
        return labels(i);
      }
      // Default: percentage labels at boundaries (0%, ..., 100%)
      const pct = Math.round((i / total) * 100);
      return `${pct}%`;
    },
    [labels, total]
  );

  return (
    <div className={className}>
      <Slider
        min={0}
        max={1}
        step={0.001}
        value={[clamp01(value)]}
        onValueChange={handleValueChange}
        className="relative w-full"
      />

      {/* Labels below */}
      <div className="mt-2 flex justify-between">
        {ticks.map((i) => (
          <span key={i} className="text-small text-neutral-200">
            {renderLabel(i)}
          </span>
        ))}
      </div>
    </div>
  );
};

export default SingleHandleSlider;
