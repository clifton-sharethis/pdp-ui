import React, { useCallback, useMemo, useRef } from "react";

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
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragging = useRef<boolean>(false);

  const getValueFromClientX = useCallback((clientX: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const ratio = rect.width === 0 ? 0 : x / rect.width;
    return clamp01(ratio);
  }, []);

  const onPointerDownTrack = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const next = getValueFromClientX(e.clientX);
      onChange(next);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      dragging.current = true;
    },
    [getValueFromClientX, onChange]
  );

  const onPointerDownHandle = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      dragging.current = true;
    },
    []
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging.current) return;
      const next = getValueFromClientX(e.clientX);
      onChange(next);
    },
    [getValueFromClientX, onChange]
  );

  const onPointerUp = useCallback(() => {
    dragging.current = false;
  }, []);

  // percentages
  const activeWidth = clamp01(value) * 100;
  const handleLeft = activeWidth;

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
      <div
        className="relative w-full select-none"
        ref={trackRef}
        onPointerDown={onPointerDownTrack}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        style={{ touchAction: "none" }}
      >
        {/* Base line */}
        <div className="w-full h-0 border-y-0 border-x-0 border-t-[3px] border-neutral-300 pointer-events-none" />

        {/* Active line from 0 to value */}
        <div
          className="absolute top-0 h-0 border-t-[5px] border-royal-100 pointer-events-none"
          style={{ left: `0%`, width: `${activeWidth}%`, top: "-1px" }}
        />

        {/* Handle with larger hit area (always visible) */}
        <div
          role="slider"
          aria-label="Value"
          aria-valuemin={0}
          aria-valuemax={1}
          aria-valuenow={Number(clamp01(value).toFixed(3))}
          tabIndex={0}
          className="absolute z-10 w-6 h-6 cursor-pointer flex items-center justify-center"
          style={{
            left: `${handleLeft}%`,
            top: "1.5px",
            transform: "translate(-50%, -50%)",
          }}
          onPointerDown={onPointerDownHandle}
        >
          <div className="pointer-events-none w-[10px] h-[10px] rounded-full bg-royal-100" />
        </div>
      </div>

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
