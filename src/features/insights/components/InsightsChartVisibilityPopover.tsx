import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import Checkbox from "@/components/Checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/Popover";
import Button from "@/components/ui/ShadcnButton";
import { IMPLEMENTED_CHARTS } from "@/features/insights/chart-configs";
import {
  INSIGHTS_CATEGORY_FLAG_MAP,
  INSIGHTS_CHART_CATEGORIES,
  INSIGHTS_CHART_LABELS,
  type AudienceInsightsFlags,
} from "@/features/insights/insights-visibility-config";

export interface InsightsChartVisibilityPopoverProps {
  chartIds: string[];
  audienceInsights?: AudienceInsightsFlags;
  isChartHidden: (chartId: string) => boolean;
  onApply: (visibility: Record<string, boolean>) => void;
}

export function InsightsChartVisibilityPopover({
  chartIds,
  audienceInsights,
  isChartHidden,
  onApply,
}: InsightsChartVisibilityPopoverProps) {
  const prevIsOpen = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const [localVisibility, setLocalVisibility] = useState<
    Record<string, boolean>
  >({});

  const categories = useMemo(() => {
    const chartIdSet = new Set(chartIds);
    return INSIGHTS_CHART_CATEGORIES.filter((cat) => {
      if (!audienceInsights) return true;
      const flagKey = INSIGHTS_CATEGORY_FLAG_MAP[cat.name];
      return !flagKey || audienceInsights[flagKey] !== false;
    })
      .map((cat) => ({
        name: cat.name,
        items: cat.chartIds
          .filter((id) => chartIdSet.has(id))
          .map((id) => ({ id, label: INSIGHTS_CHART_LABELS[id] || id })),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [chartIds, audienceInsights]);

  const allChartItems = useMemo(
    () => categories.flatMap((cat) => cat.items),
    [categories]
  );

  useEffect(
    function initLocalVisibility() {
      if (isOpen && !prevIsOpen.current) {
        const visibility: Record<string, boolean> = {};
        allChartItems.forEach(({ id }) => {
          visibility[id] = IMPLEMENTED_CHARTS.has(id)
            ? !isChartHidden(id)
            : false;
        });
        setLocalVisibility(visibility);
      }
      prevIsOpen.current = isOpen;
    },
    [isOpen, allChartItems, isChartHidden]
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
      allChartItems.forEach(({ id }) => {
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
      allChartItems.forEach(({ id }) => {
        if (IMPLEMENTED_CHARTS.has(id)) {
          newVisibility[id] = false;
        }
      });
      return newVisibility;
    });
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button className="gap-2 max-sm:h-12 max-sm:w-12 max-sm:p-0">
          <span className="max-lg:hidden">Edit Insights</span>
          <ChevronDown size={16} />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-auto min-w-[720px] max-w-[95vw] p-0"
      >
        <div className="flex flex-wrap items-start gap-6 p-4">
          {categories.map((cat) => {
            // Long categories (e.g. Demographics) flow into 2 columns so the
            // popover doesn't grow taller than the viewport.
            const twoColumns = cat.items.length > 12;
            return (
              <div key={cat.name} className="flex flex-col gap-2">
                <span className="text-sm font-bold text-neutral-50">
                  {cat.name}
                </span>
                <div
                  className={
                    twoColumns
                      ? "columns-2 [column-gap:1.5rem]"
                      : "flex flex-col gap-2"
                  }
                >
                  {cat.items.map(({ id, label }) => (
                    <div
                      key={id}
                      className={twoColumns ? "break-inside-avoid pb-2" : undefined}
                    >
                      <Checkbox
                        label={label}
                        checked={localVisibility[id] ?? true}
                        disabled={!IMPLEMENTED_CHARTS.has(id)}
                        onChange={(e) =>
                          handleCheckboxChange(id, e.target.checked)
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-neutral-600 p-3 flex justify-between items-center">
          <div className="flex gap-2">
            <Button variant="ghost" onClick={handleSelectAll}>
              Select All
            </Button>
            <Button variant="ghost" onClick={handleDeselectAll}>
              Clear All
            </Button>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="default"
              onClick={() => setIsOpen(false)}
            >
              Cancel
            </Button>
            <Button
              size="default"
              onClick={() => {
                onApply(localVisibility);
                setIsOpen(false);
              }}
            >
              Apply
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
