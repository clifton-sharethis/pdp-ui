import { useMemo } from "react";

import { formatHumanReadableNumber } from "@/lib/valueFormatters";

interface StackedRatioBarChartProps {
  data: {
    [x: string]: {
      percentage: number;
      value?: number;
    };
  };
  labelMapping?: {
    [x: string]: string;
  };
  metric?: "percentage" | "total";
}

const StackedRatioBarChart = ({
  data,
  labelMapping,
  metric = "percentage",
}: StackedRatioBarChartProps) => {
  const normalizedData = useMemo(
    () =>
      Object.entries(data).map(([label, result]) => ({
        label: labelMapping?.[label] || label,
        value: result.percentage,
      })),
    [data, labelMapping]
  );

  return (
    <div className="grid gap-4">
      {normalizedData.map((item) => (
        <div key={item.label} className="">
          <div className="flex justify-between gap-1">
            <h2 className="text-small text-neutral-200">{item.label}</h2>
            <p className="text-small text-neutral-100">
              {metric === "percentage" 
                ? `${Math.round(item.value * 100)}%`
                : formatHumanReadableNumber(data[Object.keys(data).find(key => (labelMapping?.[key] || key) === item.label) as string]?.value || 0)
              }
            </p>
          </div>
          <div className="mt-1 h-2 rounded-lg bg-royal-light-300 relative">
            <span
              className="h-full bg-royal rounded-lg absolute top-0 left-0"
              style={{
                width: `${Math.round(item.value * 100)}%`,
              }}
            ></span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default StackedRatioBarChart;
