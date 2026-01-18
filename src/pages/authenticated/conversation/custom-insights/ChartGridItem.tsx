import { useNavigate } from "react-router";

import { useChartVisibility } from "@/stores/use-insights-store";

interface ChartGridItemProps {
  chartId: string;
  children: React.ReactNode;
}

export default function ChartGridItem({
  chartId,
  children,
}: ChartGridItemProps) {
  const { isHidden } = useChartVisibility(chartId);
  const navigate = useNavigate();

  if (isHidden) {
    return null;
  }

  const handleClick = (e: React.MouseEvent) => {
    // Don't navigate if clicking on header buttons or action bar
    const target = e.target as HTMLElement;
    if (
      target.closest("button") ||
      target.closest('[data-graph-component="actions"]')
    ) {
      return;
    }

    navigate(chartId);
  };

  return (
    <div
      onClick={handleClick}
      className="cursor-pointer hover:shadow-lg transition-shadow rounded-2xl h-full"
    >
      {children}
    </div>
  );
}
