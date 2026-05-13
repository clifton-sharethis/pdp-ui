import { InsightsChartVisibilityPopover } from "@/features/insights/components/InsightsChartVisibilityPopover";
import { useInsightsStore } from "@/stores/use-insights-store";

import type { AudienceInsightsFlags } from "@/features/insights/insights-visibility-config";

export type { AudienceInsightsFlags };

interface EditInsightsPopoverProps {
  chartIds: string[];
  audienceInsights?: AudienceInsightsFlags;
}

export default function EditInsightsPopover({
  chartIds,
  audienceInsights,
}: EditInsightsPopoverProps) {
  const isChartHidden = useInsightsStore((s) => s.isChartHidden);
  const applyBulkChanges = useInsightsStore((s) => s.applyBulkChanges);

  return (
    <InsightsChartVisibilityPopover
      chartIds={chartIds}
      audienceInsights={audienceInsights}
      isChartHidden={isChartHidden}
      onApply={applyBulkChanges}
    />
  );
}
