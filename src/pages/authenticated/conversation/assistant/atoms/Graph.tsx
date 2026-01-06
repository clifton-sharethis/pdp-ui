import { ParentSize } from "@visx/responsive";
import html2canvas from "html2canvas";
import {
  CircleOff,
  Download,
  FilterX,
  Heart,
  ImageDown,
  Loader2,
  Pencil,
  PieChart,
  Table2,
  X,
} from "lucide-react";
import React, { useRef } from "react";
import { twMerge } from "tailwind-merge";

import Button from "@/components/Button";
import DescriptionEditor from "@/components/DescriptionEditor";
import IconButton from "@/components/IconButton";
import Select from "@/components/Select";
import TitleEditor from "@/components/TitleEditor";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { GraphMetric } from "@/models/HistoryItem/Graph";

const GraphContext = React.createContext<{
  containerRef: React.RefObject<HTMLDivElement>;
}>({
  containerRef: { current: null },
});

const useGraphContext = () => {
  return React.useContext(GraphContext);
};

function Graph({
  children,
  isLoading,
  className,
}: {
  children: React.ReactNode;
  isLoading?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <GraphContext.Provider value={{ containerRef }}>
      <div
        ref={containerRef}
        data-graph-component="container"
        className={twMerge(
          "border border-neutral-400 rounded-2xl overflow-hidden relative",
          className
        )}
      >
        {isLoading && (
          <div className="absolute right-4 top-4 grid place-items-center">
            <Loader2 size={16} className="animate-spin" />
          </div>
        )}
        {children}
      </div>
    </GraphContext.Provider>
  );
}

Graph.Header = function GraphHeader({
  title,
  description,
  onChangeTitle,
  onChangeDescription,
  disabled = false,
  isEditMode = false,
  isFavorited = false,
  onToggleEditMode,
  onToggleFavorite,
  onRemove,
}: {
  title: string;
  description: string;
  onChangeTitle: (title: string) => void;
  onChangeDescription: (description: string) => void;
  disabled?: boolean;
  isEditMode?: boolean;
  isFavorited?: boolean;
  onToggleEditMode?: () => void;
  onToggleFavorite?: () => void;
  onRemove?: () => void;
}) {
  return (
    <div
      data-graph-title={title}
      data-graph-description={description}
      className="relative space-y-1 sm:space-y-2 p-4 sm:p-6 !pt-8 bg-neutral-600 rounded-t-2xl"
    >
      {disabled ? (
        <>
          <h2 className="text-h4 text-left inline mb-2 pl-2">{title}</h2>
          <p className="text-p mb-2 pl-2">{description || "Add a description"}</p>
        </>
      ) : (
        <>
          <TitleEditor initialValue={title} onSave={onChangeTitle} />
          <DescriptionEditor
            initialValue={description}
            onSave={onChangeDescription}
          />
        </>
      )}

      {/* MARK: Actions */}
      {(onToggleEditMode || onToggleFavorite || onRemove) && (
        <div className="absolute top-0 right-2 flex items-center gap-1 !m-1">
          {onToggleEditMode && (
            <IconButton
              onClick={onToggleEditMode}
              tooltip={isEditMode ? "Switch to Read Mode" : "Edit"}
              className="text-black hover:bg-black/10"
            >
              <Pencil size={18} />
            </IconButton>
          )}
          {onToggleFavorite && (
            <IconButton
              onClick={onToggleFavorite}
              tooltip="Add to favorites"
              className={twMerge(
                "text-black hover:bg-black/10",
                isFavorited && "text-red-500"
              )}
            >
              <Heart size={18} fill={isFavorited ? "currentColor" : "none"} />
            </IconButton>
          )}
          {onRemove && (
            <IconButton
              onClick={onRemove}
              tooltip="Remove chart"
              className="text-black hover:bg-black/10"
            >
              <X size={18} />
            </IconButton>
          )}
        </div>
      )}
    </div>
  );
};

Graph.Actions = function GraphActions({
  children,
  className,
  isEditMode = true,
}: {
  children: React.ReactNode;
  className?: string;
  isEditMode?: boolean;
}) {
  // Only render in edit mode
  if (!isEditMode) {
    return null;
  }

  return (
    <div
      data-graph-component="actions"
      className={twMerge(
        "remove-from-png flex gap-2 py-2 px-5 bg-white border-y border-gray-200 items-center justify-end flex-wrap",
        className
      )}
    >
      {children}
    </div>
  );
};

Graph.CapturePNG = function GraphCapturePNG() {
  const { containerRef } = useGraphContext();

  const handleClick = () => {
    if (!containerRef.current) {
      return;
    }

    html2canvas(containerRef.current, {
      ignoreElements: (element) => {
        return element.classList.contains("remove-from-png");
      },
      scale: 2,
      backgroundColor: null,
    }).then((canvas) => {
      const ctx = canvas.getContext("2d");

      if (ctx !== null) {
        ctx.imageSmoothingEnabled = true;
      }

      const link = document.createElement("a");
      link.download = `graph.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    });
  };

  const featureFlags = useOrganizationFeatureFlags();

  return (
    featureFlags.show_chart_action_bar && (
      <IconButton
        onClick={handleClick}
        className="self-center"
        tooltip="Download PNG"
      >
        <ImageDown size={24} />
      </IconButton>
    )
  );
};

Graph.DownloadCSV = function GraphDownloadCSV({
  onClick,
}: {
  onClick?: () => void;
}) {
  const featureFlags = useOrganizationFeatureFlags();

  if (!onClick) {
    return null;
  }

  return (
    featureFlags.show_chart_action_bar && (
      <IconButton
        onClick={onClick}
        className="self-center"
        tooltip="Download CSV"
      >
        <Download size={24} />
      </IconButton>
    )
  );
};

Graph.ClearFilters = function GraphClearFilters({
  onClick,
}: {
  onClick: () => void;
}) {
  const featureFlags = useOrganizationFeatureFlags();

  return (
    featureFlags.show_chart_action_bar && (
      <IconButton
        onClick={onClick}
        className="self-center text-royal bg-royal-light-300 rounded-md"
        tooltip="Clear filters"
      >
        <FilterX fill="currentColor" size={24} />
      </IconButton>
    )
  );
};

Graph.SelectMetric = function GraphSelectMetric({
  metric,
  metrics,
  onChange,
}: {
  metric: GraphMetric;
  metrics: GraphMetric[];
  onChange: (metric: GraphMetric) => void;
}) {
  const metricLabels: { value: GraphMetric; label: string }[] = metrics.map(
    (m) => ({
      value: m,
      label: `Show ${m === "overindex" ? "index" : m}`,
    })
  );

  const getMetricValue = (metric: GraphMetric) => {
    if (!metric) {
      return null;
    }

    return metricLabels.find((m) => m.value === metric);
  };

  return (
    <div className="flex-0 w-[240px]">
      {/* TODO: Create a good select component */}
      <Select
        withContainer
        options={metricLabels}
        value={getMetricValue(metric)}
        onChange={(value: { value: string }) =>
          onChange(value.value as "total" | "percentage" | "overindex")
        }
        className="border border-neutral-400 rounded-md bg-white"
      />
    </div>
  );
};

Graph.ToggleTable = function GraphToggleTable({
  show,
  onToggle,
}: {
  show: boolean;
  onToggle: () => void;
}) {
  const featureFlags = useOrganizationFeatureFlags();

  return (
    featureFlags.show_chart_action_bar && (
      <Button
        onClick={onToggle}
        preset="green"
        className="flex gap-2 items-center justify-center h-[38px] whitespace-nowrap"
      >
        {show ? (
          <>
            <PieChart size={24} />
            Show graph
          </>
        ) : (
          <>
            <Table2 size={24} />
            Show data
          </>
        )}
      </Button>
    )
  );
};

Graph.Content = function GraphContent({
  children,
}: {
  children: (args: { width: number; height: number }) => React.ReactNode;
}) {
  return (
    <div data-graph-component="content" className="bg-white">
      <ParentSize>{children}</ParentSize>
    </div>
  );
};

Graph.EmptyMessage = function GraphEmptyMessage({
  message,
}: {
  message?: string;
}) {
  return (
    <div className="w-full h-full grid place-items-center max-w-[260px] mx-auto gap-2 py-16">
      <CircleOff size={60} className="text-gray-300" />
      <p className="text-p text-center">
        {message || "No data available. Try changing the audience definition."}
      </p>
    </div>
  );
};

export default Graph;
