import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import Checkbox from "@/components/Checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/Popover";
import Button from "@/components/ui/ShadcnButton";
import { useInsightsStore } from "@/stores/use-insights-store";

import { IMPLEMENTED_CHARTS } from "./chartConfigs";

interface EditInsightsPopoverProps {
  chartIds: string[];
}

const CHART_LABELS: Record<string, string> = {
  "20-dashboard": "Age",
  "12-dashboard": "ASN Org",
  "1-dashboard": "Categories",
  "2-dashboard": "Channel",
  "13-dashboard": "City",
  "5-dashboard": "Concepts",
  "31-dashboard": "Country",
  "3-dashboard": "Date",
  "18-dashboard": "Device Type",
  "4-dashboard": "Domain",
  "21-dashboard": "Dwelling Type",
  "22-dashboard": "Education",
  "23-dashboard": "Gender",
  "24-dashboard": "Home Owner",
  "26-dashboard": "Household Income",
  "28-dashboard": "Household Net Worth",
  "25-dashboard": "Income",
  "17-dashboard": "Language",
  "27-dashboard": "Marital Status",
  "29-dashboard": "Occupation Category",
  "19-dashboard": "OS",
  "30-dashboard": "Political Party",
  "14-dashboard": "Postal Code",
  "32-dashboard": "State",
};

export default function EditInsightsPopover({
  chartIds,
}: EditInsightsPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [localVisibility, setLocalVisibility] = useState<
    Record<string, boolean>
  >({});

  const { isChartHidden, applyBulkChanges } = useInsightsStore();

  const chartItems = useMemo(() => {
    return chartIds
      .map((id) => ({
        id,
        label: CHART_LABELS[id] || id,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [chartIds]);

  const prevIsOpen = useRef(false);

  useEffect(
    function initLocalVisibility() {
      if (isOpen && !prevIsOpen.current) {
        const visibility: Record<string, boolean> = {};
        chartItems.forEach(({ id }) => {
          // Non-implemented charts default to false, implemented ones use store state
          visibility[id] = IMPLEMENTED_CHARTS.has(id)
            ? !isChartHidden(id)
            : false;
        });
        setLocalVisibility(visibility);
      }
      prevIsOpen.current = isOpen;
    },
    [isOpen, chartItems, isChartHidden]
  );

  const handleCheckboxChange = (chartId: string, checked: boolean) => {
    setLocalVisibility((prev) => ({
      ...prev,
      [chartId]: checked,
    }));
  };

  const handleSelectAll = () => {
    setLocalVisibility((prev) => {
      const newVisibility = { ...prev };
      chartItems.forEach(({ id }) => {
        if (IMPLEMENTED_CHARTS.has(id)) {
          newVisibility[id] = true;
        }
      });
      return newVisibility;
    });
  };

  const handleDeselectAll = () => {
    setLocalVisibility((prev) => {
      const newVisibility = { ...prev };
      chartItems.forEach(({ id }) => {
        if (IMPLEMENTED_CHARTS.has(id)) {
          newVisibility[id] = false;
        }
      });
      return newVisibility;
    });
  };

  const handleCancel = () => {
    setIsOpen(false);
  };

  const handleApply = () => {
    applyBulkChanges(localVisibility);
    setIsOpen(false);
  };

  // MARK: Render
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button className="gap-2 max-sm:h-12 max-sm:w-12 max-sm:p-0">
          <span className="max-lg:hidden">Edit Insights</span>
          <ChevronDown size={16} />
        </Button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-[720px] p-0">
        <div className="grid grid-cols-3 p-4 gap-3">
          {chartItems.map(({ id, label }) => (
            <Checkbox
              key={id}
              label={label}
              checked={localVisibility[id] ?? true}
              disabled={!IMPLEMENTED_CHARTS.has(id)}
              onChange={(e) => handleCheckboxChange(id, e.target.checked)}
            />
          ))}
        </div>

        <div className="bg-neutral-600 p-3 flex justify-between items-center">
          <div className="flex gap-2">
            <Button variant="ghost" onClick={handleSelectAll}>
              Select All
            </Button>
            <Button variant="ghost" onClick={handleDeselectAll}>
              Deselect All
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="default" onClick={handleCancel}>
              Cancel
            </Button>
            <Button size="default" onClick={handleApply}>
              Apply
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
