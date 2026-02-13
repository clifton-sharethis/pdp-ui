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

export type AudienceInsightsFlags = {
  onlineBehavior: boolean;
  demographics: boolean;
  geographics: boolean;
};

interface EditInsightsPopoverProps {
  chartIds: string[];
  audienceInsights?: AudienceInsightsFlags;
}

const CHART_LABELS: Record<string, string> = {
  "20-dashboard": "Age",
  "12-dashboard": "ASN Org",
  "1-dashboard": "Top Categories",
  "2-dashboard": "Top Channel",
  "13-dashboard": "City",
  "5-dashboard": "Top Topics",
  "31-dashboard": "Country",
  "3-dashboard": "Interest Over Time",
  "18-dashboard": "Device Type",
  "4-dashboard": "Top Domain",
  "21-dashboard": "Dwelling Type",
  "22-dashboard": "Education",
  "23-dashboard": "Gender",
  "24-dashboard": "Home Ownership",
  "26-dashboard": "Household Income",
  "28-dashboard": "Net Worth",
  "25-dashboard": "Income",
  "17-dashboard": "Language",
  "27-dashboard": "Marital Status",
  "29-dashboard": "Occupation",
  "19-dashboard": "OS",
  "30-dashboard": "Political Party",
  "14-dashboard": "Postal Code",
  "32-dashboard": "State",
};

const CATEGORY_FLAG_MAP: Record<string, keyof AudienceInsightsFlags> = {
  "Online Behavior": "onlineBehavior",
  Demographics: "demographics",
  Geographics: "geographics",
};

const CHART_CATEGORIES: { name: string; chartIds: string[] }[] = [
  {
    name: "Online Behavior",
    chartIds: [
      "5-dashboard",
      "1-dashboard",
      "2-dashboard",
      "3-dashboard",
      "4-dashboard",
      "12-dashboard",
      "18-dashboard",
      "17-dashboard",
      "19-dashboard",
    ],
  },
  {
    name: "Demographics",
    chartIds: [
      "20-dashboard",
      "23-dashboard",
      "25-dashboard",
      "21-dashboard",
      "22-dashboard",
      "24-dashboard",
      "26-dashboard",
      "27-dashboard",
      "28-dashboard",
      "29-dashboard",
      "30-dashboard",
    ],
  },
  {
    name: "Geographics",
    chartIds: [
      "31-dashboard",
      "32-dashboard",
      "13-dashboard",
      "14-dashboard",
    ],
  },
];

export default function EditInsightsPopover({
  chartIds,
  audienceInsights,
}: EditInsightsPopoverProps) {
  // MARK: resources
  const prevIsOpen = useRef(false);

  // MARK: stores
  const { isChartHidden, applyBulkChanges } = useInsightsStore();

  // MARK: state
  const [isOpen, setIsOpen] = useState(false);
  const [localVisibility, setLocalVisibility] = useState<
    Record<string, boolean>
  >({});

  // MARK: memos
  const categories = useMemo(() => {
    const chartIdSet = new Set(chartIds);
    return CHART_CATEGORIES.filter((cat) => {
      if (!audienceInsights) return true;
      const flagKey = CATEGORY_FLAG_MAP[cat.name];
      return !flagKey || audienceInsights[flagKey] !== false;
    })
      .map((cat) => ({
        name: cat.name,
        items: cat.chartIds
          .filter((id) => chartIdSet.has(id))
          .map((id) => ({ id, label: CHART_LABELS[id] || id })),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [chartIds, audienceInsights]);

  const allChartItems = useMemo(
    () => categories.flatMap((cat) => cat.items),
    [categories]
  );

  // MARK: effects
  useEffect(
    function initLocalVisibility() {
      if (isOpen && !prevIsOpen.current) {
        const visibility: Record<string, boolean> = {};
        allChartItems.forEach(({ id }) => {
          // Non-implemented charts default to false, implemented ones use store state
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

  // MARK: handlers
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

  const handleCancel = () => {
    setIsOpen(false);
  };

  const handleApply = () => {
    applyBulkChanges(localVisibility);
    setIsOpen(false);
  };

  // MARK: render
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button className="gap-2 max-sm:h-12 max-sm:w-12 max-sm:p-0">
          <span className="max-lg:hidden">Edit Insights</span>
          <ChevronDown size={16} />
        </Button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-[720px] p-0">
        <div className="grid grid-cols-3 gap-4 p-4">
          {categories.map((cat) => (
            <div key={cat.name} className="flex flex-col gap-2">
              <span className="text-sm font-bold text-neutral-50">
                {cat.name}
              </span>
              {cat.items.map(({ id, label }) => (
                <Checkbox
                  key={id}
                  label={label}
                  checked={localVisibility[id] ?? true}
                  disabled={!IMPLEMENTED_CHARTS.has(id)}
                  onChange={(e) => handleCheckboxChange(id, e.target.checked)}
                />
              ))}
            </div>
          ))}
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
