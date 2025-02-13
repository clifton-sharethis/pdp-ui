import { useMemo } from "react";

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
}

const StackedRatioBarChart = ({
  data,
  labelMapping,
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
              {Math.round(item.value * 100)}%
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
