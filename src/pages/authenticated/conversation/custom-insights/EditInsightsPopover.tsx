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

export const IMPLEMENTED_CHARTS = new Set([
  "1-dashboard",
  "2-dashboard",
  "3-dashboard",
  "4-dashboard",
  "5-dashboard",
  "20-dashboard",
  "21-dashboard",
  "22-dashboard",
  "23-dashboard",
  "24-dashboard",
  "25-dashboard",
  "26-dashboard",
  "27-dashboard",
  "28-dashboard",
  "29-dashboard",
  "30-dashboard",
  "31-dashboard",
  "32-dashboard",
]);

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
  const chart12State = useChartState("12-dashboard");
  const chart13State = useChartState("13-dashboard");
  const chart14State = useChartState("14-dashboard");
  const chart15State = useChartState("15-dashboard");
  const chart16State = useChartState("16-dashboard");
  const chart17State = useChartState("17-dashboard");
  const chart18State = useChartState("18-dashboard");
  const chart19State = useChartState("19-dashboard");
  const chart20State = useChartState("20-dashboard");
  const chart21State = useChartState("21-dashboard");
  const chart22State = useChartState("22-dashboard");
  const chart23State = useChartState("23-dashboard");
  const chart24State = useChartState("24-dashboard");
  const chart25State = useChartState("25-dashboard");
  const chart26State = useChartState("26-dashboard");
  const chart27State = useChartState("27-dashboard");
  const chart28State = useChartState("28-dashboard");
  const chart29State = useChartState("29-dashboard");
  const chart30State = useChartState("30-dashboard");
  const chart31State = useChartState("31-dashboard");
  const chart32State = useChartState("32-dashboard");

  const chartStates = useMemo(() => {
    const allChartStates: Record<string, ReturnType<typeof useChartState>> = {
      "1-dashboard": chart1State,
      "2-dashboard": chart2State,
      "3-dashboard": chart3State,
      "4-dashboard": chart4State,
      "5-dashboard": chart5State,
      "12-dashboard": chart12State,
      "13-dashboard": chart13State,
      "14-dashboard": chart14State,
      "15-dashboard": chart15State,
      "16-dashboard": chart16State,
      "17-dashboard": chart17State,
      "18-dashboard": chart18State,
      "19-dashboard": chart19State,
      "20-dashboard": chart20State,
      "21-dashboard": chart21State,
      "22-dashboard": chart22State,
      "23-dashboard": chart23State,
      "24-dashboard": chart24State,
      "25-dashboard": chart25State,
      "26-dashboard": chart26State,
      "27-dashboard": chart27State,
      "28-dashboard": chart28State,
      "29-dashboard": chart29State,
      "30-dashboard": chart30State,
      "31-dashboard": chart31State,
      "32-dashboard": chart32State,
    };

    return chartIds
      .map((id) => ({
        id,
        label: CHART_LABELS[id] || id,
        state: allChartStates[id],
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [
    chartIds,
    chart1State,
    chart2State,
    chart3State,
    chart4State,
    chart5State,
    chart12State,
    chart13State,
    chart14State,
    chart15State,
    chart16State,
    chart17State,
    chart18State,
    chart19State,
    chart20State,
    chart21State,
    chart22State,
    chart23State,
    chart24State,
    chart25State,
    chart26State,
    chart27State,
    chart28State,
    chart29State,
    chart30State,
    chart31State,
    chart32State,
  ]);

  const prevIsOpen = useRef(false);

  useEffect(
    function initLocalVisibility() {
      if (isOpen && !prevIsOpen.current) {
        const visibility: Record<string, boolean> = {};
        chartStates.forEach(({ id, state }) => {
          // Non-implemented charts default to false, implemented ones use state
          visibility[id] = IMPLEMENTED_CHARTS.has(id) ? !state.isHidden : false;
        });
        setLocalVisibility(visibility);
      }
      prevIsOpen.current = isOpen;
    },
    [isOpen, chartStates]
  );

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
      // Only apply changes to implemented charts
      if (!IMPLEMENTED_CHARTS.has(id)) return;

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
        <Button className="gap-2 max-sm:h-12 max-sm:w-12 max-sm:p-0">
          <span className="max-lg:hidden">Edit Insights</span>
          <ChevronDown size={16} />
        </Button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-[720px] p-0">
        <div className="grid grid-cols-3 p-4 gap-3">
          {chartStates.map(({ id, label }) => (
            <Checkbox
              key={id}
              label={label}
              checked={localVisibility[id] ?? true}
              disabled={!IMPLEMENTED_CHARTS.has(id)}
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
