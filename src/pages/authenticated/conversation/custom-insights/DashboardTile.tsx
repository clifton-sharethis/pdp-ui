import { Loader2 } from "lucide-react";
import { useCallback } from "react";
import { toast } from "sonner";

import { InsightsFieldBody } from "@/features/insights/components/InsightsFieldBody";
import { useConversationFieldInsightsQuery } from "@/features/insights/hooks/useConversationFieldInsightsQuery";
import { useCurrentConversationMutation } from "@/hooks/useCurrentConversationMutation";
import { Conversation } from "@/models/Conversation";
import { GraphMetric, GraphType } from "@/models/HistoryItem/Graph";
import { useChartVisibility } from "@/stores/use-insights-store";

interface DashboardTileProps {
  field: string;
  metric: GraphMetric;
  type: GraphType;
  title: string;
  description: string;
  conversation: Conversation;
  isEmptyConversation?: boolean;
  disabled?: boolean;
  chartId: string;
  detailView?: boolean;
}

const DashboardTile = ({
  field,
  metric,
  type,
  title,
  description,
  conversation,
  isEmptyConversation = true,
  disabled = false,
  chartId,
  detailView = false,
}: DashboardTileProps) => {
  const { mutate } = useCurrentConversationMutation();
  const { isHidden } = useChartVisibility(chartId);

  const onAddTopicAsKeyword = useCallback(
    (topic: string) => {
      const existingKeywords = conversation?.audience?.keywords || [];
      if (!existingKeywords.includes(topic)) {
        mutate({
          ...conversation,
          audience: {
            ...conversation.audience,
            keywords: [...existingKeywords, topic],
          },
        });
        toast.success(`Topic "${topic}" added as a keyword.`);
      } else {
        toast.warning(`Topic "${topic}" is already a keyword.`);
      }
    },
    [conversation, mutate]
  );

  const { data, isLoading, isError } = useConversationFieldInsightsQuery({
    conversation,
    field,
    metric,
    type,
    isEmptyConversation,
    chartId,
  });

  if (isHidden) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="p-4 text-p border border-neutral-400 rounded-md w-full text-center grid place-items-center min-h-[640px]">
        <Loader2 className="animate-spin text-royal" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-4 text-p bg-red-50 border border-red-600 rounded-md w-full text-center grid place-items-center">
        There was an error trying to get your data, please try again or contact
        support.
      </div>
    );
  }

  return (
    <InsightsFieldBody
      field={field}
      metric={metric}
      type={type}
      title={title}
      description={description}
      data={data}
      chartId={chartId}
      disabled={disabled}
      detailView={detailView}
      onAddTopicAsKeyword={onAddTopicAsKeyword}
    />
  );
};

export default DashboardTile;
