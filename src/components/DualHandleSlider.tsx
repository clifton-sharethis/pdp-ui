import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type LabelsProp = string[] | ((index: number) => React.ReactNode);

export type DualHandleSliderChange = {
  minIndex: number;
  maxIndex: number;
};

export type DualHandleSliderProps = {
  subdivisions: number; // total number of points including ends
  defaultMinIndex?: number;
  defaultMaxIndex?: number;
  labels?: LabelsProp;
  onChange?: (value: DualHandleSliderChange) => void;
  className?: string;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export const DualHandleSlider: React.FC<DualHandleSliderProps> = ({
  subdivisions,
  defaultMinIndex = 0,
  defaultMaxIndex,
  labels,
  onChange,
  className,
}) => {
  const total = Math.max(2, Math.floor(subdivisions));
  // Enforce at least 1 subdivision between min and max
  const [minIndex, setMinIndex] = useState(() =>
    clamp(defaultMinIndex, 0, total - 2)
  );
  const [maxIndex, setMaxIndex] = useState(() =>
    clamp(
      defaultMaxIndex !== undefined ? defaultMaxIndex : total - 1,
      Math.min(defaultMinIndex ?? 0, total - 2) + 1,
      total - 1
    )
  );

  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragging = useRef<null | { type: "min" | "max" }>(null);

  useEffect(() => {
    if (onChange) onChange({ minIndex, maxIndex });
  }, [minIndex, maxIndex]);

  const getPositionFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return 0;
      const rect = track.getBoundingClientRect();
      const x = clamp(clientX - rect.left, 0, rect.width);
      const ratio = rect.width === 0 ? 0 : x / rect.width;
      // Snap to centers of each subdivision so handles align with label centers
      const index = Math.round(ratio * total - 0.5);
      return clamp(index, 0, total - 1);
    },
    [total]
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, type: "min" | "max") => {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      dragging.current = { type };
    },
    []
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging.current) return;
      const index = getPositionFromClientX(e.clientX);
      if (dragging.current.type === "min") {
        const next = clamp(index, 0, Math.max(0, maxIndex - 1));
        setMinIndex((prev) => (prev === next ? prev : next));
      } else {
        const next = clamp(index, Math.min(total - 1, minIndex + 1), total - 1);
        setMaxIndex((prev) => (prev === next ? prev : next));
      }
    },
    [getPositionFromClientX, maxIndex, minIndex, total]
  );

  const onPointerUp = useCallback(() => {
    dragging.current = null;
  }, []);

  // Map index to percentage position of the center of its subdivision
  const centerPercentFromIndex = useCallback(
    (index: number) => ((index + 0.5) / total) * 100,
    [total]
  );

  const minLeft = centerPercentFromIndex(minIndex);
  const maxLeft = centerPercentFromIndex(maxIndex);
  const activeLeft = minLeft;
  const activeWidth = ((maxIndex - minIndex) / total) * 100;

  const renderLabel = useCallback(
    (i: number) => {
      if (!labels) return null;
      if (Array.isArray(labels)) return labels[i] ?? null;
      return labels(i);
    },
    [labels]
  );

  const ticks = useMemo(
    () => Array.from({ length: total }, (_, i) => i),
    [total]
  );

  return (
    <div className={className}>
      <div
        className="relative w-full select-none"
        ref={trackRef}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        {/* Base line */}
        <div className="w-full h-0 border-y-0 border-x-0 border-t-[3px] border-neutral-100 pointer-events-none" />

        {/* Active line spanning between min and max */}
        <div
          className="absolute top-0 h-0 border-t-[5px] border-royal-100 pointer-events-none"
          style={{
            left: `${activeLeft}%`,
            width: `${Math.max(0, activeWidth)}%`,
            top: "-1px",
          }}
        />

        {/* Min handle with larger hit area */}
        <div
          role="slider"
          aria-label="Minimum"
          aria-valuemin={0}
          aria-valuemax={total - 1}
          aria-valuenow={minIndex}
          tabIndex={0}
          className="absolute z-10 w-6 h-6 cursor-pointer flex items-center justify-center"
          style={{
            left: `${minLeft}%`,
            top: "1.5px",
            transform: "translate(-50%, -50%)",
          }}
          onPointerDown={(e) => onPointerDown(e, "min")}
        >
          <div className="pointer-events-none w-[10px] h-[10px] rounded-full bg-royal-100" />
        </div>

        {/* Max handle with larger hit area */}
        <div
          role="slider"
          aria-label="Maximum"
          aria-valuemin={0}
          aria-valuemax={total - 1}
          aria-valuenow={maxIndex}
          tabIndex={0}
          className="absolute z-10 w-6 h-6 cursor-pointer flex items-center justify-center"
          style={{
            left: `${maxLeft}%`,
            top: "1.5px",
            transform: "translate(-50%, -50%)",
          }}
          onPointerDown={(e) => onPointerDown(e, "max")}
        >
          <div className="pointer-events-none w-[10px] h-[10px] rounded-full bg-royal-100" />
        </div>
      </div>

      {/* Subdivision labels */}
      {labels && (
        <div
          className="mt-2 grid"
          style={{
            gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))`,
          }}
        >
          {ticks.map((i) => (
            <div key={i} className="text-center text-small text-neutral-200">
              {renderLabel(i)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DualHandleSlider;
