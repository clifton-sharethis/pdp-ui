import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";

interface PercentileSliderProps {
  value: number[];
  onValueChange: (val: number[]) => void;
  onValueCommit?: (val: number[]) => void;
  labels: string[]; // New prop
  max?: number; // Optional: allow changing the scale limit
  min?: number; // Optional: allow changing the scale start
}

const PercentileSlider = ({
  value,
  onValueChange,
  labels,
  max = 50,
  min = 1,
  onValueCommit,
}: PercentileSliderProps) => {
  return (
    <div className="w-full space-y-2">
      <SliderPrimitive.Root
        className="relative flex items-center select-none touch-none w-full h-5"
        value={value}
        max={max}
        min={min}
        step={1}
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
      >
        {/* The Track (Background) */}
        <SliderPrimitive.Track className="bg-royal/20 relative grow rounded-full h-1.5">
          {/* The Range (Filled part with Gradient) */}
          <SliderPrimitive.Range className="absolute bg-gradient-to-r from-royal/40 to-royal rounded-full h-full" />
        </SliderPrimitive.Track>

        {/* The Thumb (Draggable Handle) */}
        <SliderPrimitive.Thumb
          className="block w-4 h-4 bg-white border-2 border-royal rounded-full shadow-md focus:outline-none focus:ring-2 focus:ring-royal/50 transition-colors cursor-pointer"
          aria-label="Threshold"
        />
      </SliderPrimitive.Root>

      {/* Dynamic Tick Marks & Labels */}
      <div className="flex justify-between px-1">
        {labels.map((label) => (
          <span
            key={label}
            className="text-[10px] font-medium uppercase tracking-tighter"
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
};

export default PercentileSlider;
