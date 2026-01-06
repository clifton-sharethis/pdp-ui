import { useChartState } from "@/hooks/useChartState";

interface ChartGridItemProps {
  chartId: string;
  children: React.ReactNode;
}

export default function ChartGridItem({
  chartId,
  children,
}: ChartGridItemProps) {
  const { isHidden } = useChartState(chartId);

  if (isHidden) {
    return null;
  }

  return <div>{children}</div>;
}
