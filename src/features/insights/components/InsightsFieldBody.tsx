import { memo, type ComponentProps } from "react";

import {
  isBarGraph,
  isCategoryBarGraph,
  isDataError,
  isLineGraph,
  isSubISOGraph,
  isWorldMapGraph,
  GraphMetric,
  GraphType,
} from "@/models/HistoryItem/Graph";
import BarGraphTile from "@/pages/authenticated/conversation/custom-insights/BarGraphTile";
import CategoryGraphTile from "@/pages/authenticated/conversation/custom-insights/CategoriesGraphTile";
import GeoMapTile from "@/pages/authenticated/conversation/custom-insights/GeoMapTile";
import LineGraphTile from "@/pages/authenticated/conversation/custom-insights/LineGraphTile";
import USStatesTile from "@/pages/authenticated/conversation/custom-insights/USStatesTile";

export type InsightsFieldResponse = {
  data: unknown;
  selectedData: string[];
  title?: string;
  description?: string;
};

export type InsightsFieldBodyProps = {
  field: string;
  metric: GraphMetric;
  type: GraphType;
  title: string;
  description: string;
  data: InsightsFieldResponse;
  chartId: string;
  disabled?: boolean;
  detailView?: boolean;
  onAddTopicAsKeyword?: (topic: string) => void;
  categoryGraphReadOnly?: boolean;
  useConversationStoreForVisibility?: boolean;
  onRemoveFromLayout?: () => void;
};

export const InsightsFieldBody = memo(function InsightsFieldBody({
  field,
  metric,
  type,
  title,
  description,
  data,
  chartId,
  disabled = false,
  detailView = false,
  onAddTopicAsKeyword,
  categoryGraphReadOnly = false,
  useConversationStoreForVisibility = true,
  onRemoveFromLayout,
}: InsightsFieldBodyProps) {
  const base = {
    data: data.data,
    selectedData: data.selectedData,
    field,
    metric,
    type,
    title: data.title || title,
    description: data.description || description,
    disabled,
    chartId,
    detailView,
    ...(field === "geo_subiso" && { geoLevel: "subiso" as const }),
  };

  if (isDataError(base)) {
    return (
      <div className="p-4 text-p bg-red-50 border border-red-600 rounded-md w-full text-center grid place-items-center">
        There was an error trying to get your data, please try again or contact
        support.
      </div>
    );
  }

  const withVisibility = { ...base, useConversationStoreForVisibility };

  const geoTileProps = {
    ...(withVisibility as ComponentProps<typeof GeoMapTile>),
    onRemoveFromLayout,
  };

  if (field === "geo_iso" && type === "geo_map") {
    return <GeoMapTile {...geoTileProps} />;
  }

  if (isWorldMapGraph(base)) {
    return <GeoMapTile {...geoTileProps} />;
  }

  if (isSubISOGraph(base)) {
    return (
      <USStatesTile
        {...(withVisibility as ComponentProps<typeof USStatesTile>)}
        onRemoveFromLayout={onRemoveFromLayout}
      />
    );
  }

  if (isLineGraph(base)) {
    return <LineGraphTile {...(withVisibility as ComponentProps<typeof LineGraphTile>)} />;
  }

  if (isCategoryBarGraph(base)) {
    return (
      <CategoryGraphTile
        {...(base as ComponentProps<typeof CategoryGraphTile>)}
        readOnly={categoryGraphReadOnly}
        useConversationStoreForVisibility={useConversationStoreForVisibility}
        onRemoveFromLayout={onRemoveFromLayout}
      />
    );
  }

  if (isBarGraph(base)) {
    return (
      <BarGraphTile
        {...(base as ComponentProps<typeof BarGraphTile>)}
        onAddTopicAsKeyword={onAddTopicAsKeyword}
        useConversationStoreForVisibility={useConversationStoreForVisibility}
        onRemoveFromLayout={onRemoveFromLayout}
      />
    );
  }

  return null;
});
