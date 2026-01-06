import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import Checkbox from "@/components/Checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/Popover";
import Button from "@/components/ui/ShadcnButton";
import { useChartState } from "@/hooks/useChartState";

interface EditInsightsPopoverProps {
  chartIds: string[];
}

const CHART_LABELS: Record<string, string> = {
  "5-dashboard": "Top Topics",
  "1-dashboard": "Top Categories",
  "2-dashboard": "Top Channels",
  "3-dashboard": "Interest Over Time",
  "4-dashboard": "Top Domains",
  "6-dashboard": "Demographics",
};

export default function EditInsightsPopover({
  chartIds,
}: EditInsightsPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [localVisibility, setLocalVisibility] = useState<
    Record<string, boolean>
  >({});

  const chart1State = useChartState("1-dashboard");
  const chart2State = useChartState("2-dashboard");
  const chart3State = useChartState("3-dashboard");
  const chart4State = useChartState("4-dashboard");
  const chart5State = useChartState("5-dashboard");
  const chart6State = useChartState("6-dashboard");

  const chartStates = useMemo(() => {
    const allChartStates: Record<string, ReturnType<typeof useChartState>> = {
      "1-dashboard": chart1State,
      "2-dashboard": chart2State,
      "3-dashboard": chart3State,
      "4-dashboard": chart4State,
      "5-dashboard": chart5State,
      "6-dashboard": chart6State,
    };

    return chartIds.map((id) => ({
      id,
      label: CHART_LABELS[id] || id,
      state: allChartStates[id],
    }));
  }, [chartIds, chart1State, chart2State, chart3State, chart4State, chart5State, chart6State]);

  const prevIsOpen = useRef(false);

  useEffect(function initLocalVisibility() {
    if (isOpen && !prevIsOpen.current) {
      const visibility: Record<string, boolean> = {};
      chartStates.forEach(({ id, state }) => {
        visibility[id] = !state.isHidden;
      });
      setLocalVisibility(visibility);
    }
    prevIsOpen.current = isOpen;
  }, [isOpen, chartStates]);

  const handleCheckboxChange = (chartId: string, checked: boolean) => {
    setLocalVisibility((prev) => ({
      ...prev,
      [chartId]: checked,
    }));
  };

  const handleCancel = () => {
    setIsOpen(false);
  };

  const handleApply = () => {
    chartStates.forEach(({ id, state }) => {
      const shouldBeVisible = localVisibility[id];
      if (shouldBeVisible && state.isHidden) {
        state.restore();
      } else if (!shouldBeVisible && !state.isHidden) {
        state.remove();
      }
    });
    setIsOpen(false);
  };

  // MARK: Render
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          className="gap-2 max-sm:h-12 max-sm:w-12 max-sm:p-0"
        >
          <span className="max-lg:hidden">Edit Insights</span>
          <ChevronDown size={16} />
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[280px] p-0">
        <div className="flex flex-col p-4 gap-3">
          {chartStates.map(({ id, label }) => (
            <Checkbox
              key={id}
              label={label}
              checked={localVisibility[id] ?? true}
              onChange={(e) => handleCheckboxChange(id, e.target.checked)}
            />
          ))}
        </div>

        <div className="bg-neutral-600 p-3 flex justify-end gap-2">
          <Button variant="ghost" size="default" onClick={handleCancel}>
            Cancel
          </Button>
          <Button size="default" onClick={handleApply}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
