import { ArrowLeft, Cloudy, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import CategoryWorldCloud from "@/components/CategoryWordCloud";
import {
  HorizontalBarChart,
  Datum as ChartDatum,
} from "@/components/charts/HorizontalBarChart";
import TableData from "@/components/charts/TableData";
import Checkbox from "@/components/Checkbox";
import IconButton from "@/components/IconButton";
import { useConversationMutation } from "@/hooks/useConversationMutation";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { formatCategories } from "@/lib/categories";
import formatMetric from "@/lib/formatMetric";
import { CategoryBarGraph } from "@/models/HistoryItem/Graph";
import { useConversationQuery } from "@/queries/conversation";

import Graph from "./Graph";
import useEntryDataHandling from "./useEntryDataHandling";

type CategoryBarGraphAtom = {
  className?: string;
  historyIndex?: string;
} & CategoryBarGraph;

const colors = ["#590094", "#CE4789", "#2F82C4"];

type Levels = "L1" | "L2" | "L3";

type View = {
  view: "wordcloud" | "category";
  category: string;
} | null;

const CategoryGraphActions = ({
  view,
  levels,
  setLevels,
  setView,
}: {
  view: View;
  levels: Levels[];
  setLevels: (levels: Levels[]) => void;
  setView: (view: View) => void;
}) => {
  if (view === null) {
    return (
      <div className="flex items-center gap-3 py-2">
        {["L1", "L2", "L3"].map((level) => (
          <Checkbox
            key={level}
            label={`Level ${level[1]}`}
            value={level}
            name={level}
            checked={levels.includes(level as Levels)}
            checkboxBackgroundColor={colors[["L1", "L2", "L3"].indexOf(level)]}
            onChange={(e) => {
              const newValue = e.currentTarget.checked
                ? [...levels, level as Levels]
                : levels.filter((l) => l !== level);

              if (newValue.length === 0) {
                toast.error("At least one level must be selected");
                return;
              }

              setLevels(newValue);
            }}
          />
        ))}
      </div>
    );
  }

  if (view.view === "wordcloud") {
    return (
      <div className="flex gap-2 items-center text-p leading-[0]">
        <IconButton className="p-1" onClick={() => setView(null)}>
          <ArrowLeft size={16} />
        </IconButton>
        <span>{formatCategories(view.category)}</span>
        <span>{">"}</span>
        <span>Top topics</span>
      </div>
    );
  }

  if (view.view === "category") {
    return (
      <div className="flex gap-2 items-center text-p leading-[0]">
        <IconButton className="p-1" onClick={() => setView(null)}>
          <ArrowLeft size={16} />
        </IconButton>

        <div className="flex items-center gap-[3px]">
          {view.category
            .split("/")
            .slice(1)
            .map(formatCategories)
            .map((name, index, all) => (
              <span className="last:font-semibold" key={`${name}-${index}`}>
                {name} {index !== all.length - 1 ? ">" : ""}
              </span>
            ))}
        </div>
      </div>
    );
  }
};

export function useCategoryGraphActions() {
  const [levels, setLevels] = useState<Array<Levels>>(["L2", "L3"]);
  const [view, setView] = useState<View>(null);
  const featureFlags = useOrganizationFeatureFlags();
  const params = useParams();
  const conversationId = params.id as string;

  console.log("conversationId", conversationId);

  const handleOpenWordCloud = (category: string) => {
    setView({ view: "wordcloud", category });
  };

  const handleOpenCategory = (category: string) => {
    setView({ view: "category", category });
  };

  const { mutate } = useConversationMutation(conversationId);
  const { data: conversation } = useConversationQuery(conversationId);

  const addCategoryAsPredictor = (category: string) => {
    if (featureFlags?.predictors && conversation) {
      const existingPredictors = Array.isArray(
        conversation?.audience?.predictors
      )
        ? [...conversation.audience.predictors]
        : [];

      if (!existingPredictors.includes(category)) {
        const newConversation = {
          ...conversation,
          audience: {
            ...conversation.audience,
            predictors: [...existingPredictors, category],
          },
        };
        mutate(newConversation);
        toast.success(
          `Category "${formatCategories(category)}" added as a predictor.`
        );
      } else {
        toast.warning(
          `Category "${formatCategories(category)}" is already a predictor.`
        );
      }
    }
  };

  const Actions = useMemo(
    () => (
      <CategoryGraphActions
        view={view}
        levels={levels}
        setLevels={setLevels}
        setView={setView}
      />
    ),
    [levels, view]
  );

  const labelFormatter = (width: number) =>
    function FormattedLabel(
      datum: ChartDatum,
      {
        x,
        y,
        dy,
        fill,
        className,
      }: {
        x: number;
        y: number;
        dy: string;
        fill: string;
        className: string;
      }
    ) {
      return (
        <>
          <text
            x={x}
            y={y}
            dy={dy}
            fill={fill}
            className={twMerge(
              className,
              datum.level !== "L3" && "cursor-pointer hover:underline"
            )}
            onClick={
              datum.level !== "L3"
                ? () => handleOpenCategory(datum.name)
                : undefined
            }
          >
            {formatCategories(datum.name)}
          </text>
          <foreignObject
            x={
              x + getTextWidth(formatCategories(datum.name), "12px Poppins") + 6
            }
            y={y - 21}
            width={width}
            height="40"
          >
            <div style={{ display: "flex", alignItems: "center" }}>
              <IconButton
                onClick={() => handleOpenWordCloud(datum.name)}
                className="p-0 remove-from-png"
                style={{
                  color: fill,
                }}
              >
                <Cloudy size={18} />
              </IconButton>
              {featureFlags?.predictors && (
                <>
                  <IconButton
                    onClick={(e) => {
                      e.stopPropagation();
                      addCategoryAsPredictor(datum.name);
                    }}
                    className="p-0 remove-from-png ml-2"
                    style={{
                      color: fill,
                    }}
                  >
                    <Plus className="text-purple-700" size={18} />
                  </IconButton>
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-xs rounded px-2 py-1 opacity-0 group-hover:opacity-100 pointer-events-none transition">
                    Add as Predictor Signal
                  </div>
                </>
              )}
            </div>
          </foreignObject>
        </>
      );
    };

  return {
    view,
    levels,
    Actions,
    setLevels,
    setView,
    onOpenWordcloud: handleOpenWordCloud,
    onOpenCategory: handleOpenCategory,
    labelFormatter,
  };
}

const CategoryBarGraphAtom = ({
  data,
  spaceOptimized,
  title,
  description,
  metric,
  historyIndex,
}: CategoryBarGraphAtom) => {
  const { view, levels, Actions, labelFormatter } = useCategoryGraphActions();

  const tableHeaders = [
    {
      label: "Name",
      key: "name" as const,
      format: (value: string) =>
        value.split("/").slice(1).map(formatCategories).join(" > "),
    },
    {
      label: "Total",
      key: "total" as const,
      format: (value: number) => formatMetric(value, "total"),
    },
    {
      label: "Index",
      key: "overindex" as const,
      format: (value: number) => formatMetric(value, "overindex"),
    },
    {
      label: "Percentage",
      key: "percentage" as const,
      format: (value: number) => formatMetric(value, "percentage"),
    },
  ];

  const getIterableData = (data: CategoryBarGraph["data"]): ChartDatum[] => {
    if (!data) return [];
    if (typeof data === "string") return [];

    const flatData = Object.values(data)
      .filter((datum) =>
        levels.find((selectedLevel) => datum.level === selectedLevel)
      )
      .reduce((acc, datum) => {
        const colorIndex = ["L1", "L2", "L3"].indexOf(datum.level as Levels);

        return [
          ...acc,
          { name: datum.key, ...datum, backgroundColor: colors[colorIndex] },
        ];
      }, [] as ChartDatum[]);

    return flatData.filter(
      (d) => !(d.name.length === 0 || d.name === "nodata")
    );
  };

  const {
    dataIterator,
    fullEntryData,
    selectedKeys,
    onClearFilters,
    onSelectKeys,
    onChangeMetric,
    onDownloadCSV,
    onChangeTitle,
    onChangeDescription,
    isPending,
    isGraphDataLoading,
  } = useEntryDataHandling<CategoryBarGraph, ChartDatum>({
    data,
    historyIndex: historyIndex as string,
    getIterableData,
    csvHeaders: tableHeaders,
  });
  const [showTable, setShowTable] = useState(false);

  const chartData = (
    view?.view === "category"
      ? (fullEntryData || dataIterator).filter(
          (row) =>
            row.name.startsWith(view.category) && row.name !== view.category
        )
      : dataIterator.filter((row) => levels.includes(row.level))
  )
    .sort((a, b) => b[metric] - a[metric])
    .slice(0, spaceOptimized && view === null ? undefined : 10);

  const isEmpty = chartData.length === 0;

  return (
    <Graph isLoading={isPending}>
      <Graph.Header
        title={title || ""}
        description={description || ""}
        onChangeTitle={onChangeTitle}
        onChangeDescription={onChangeDescription}
      />
      <Graph.Actions>
        {Actions}
        <div className="mx-auto"></div>
        <Graph.CapturePNG />
        {view === null && (
          <>
            <Graph.DownloadCSV onClick={onDownloadCSV} />
            {spaceOptimized && <Graph.ClearFilters onClick={onClearFilters} />}
            {!showTable && (
              <Graph.SelectMetric
                metric={metric}
                metrics={["overindex", "percentage", "total"]}
                onChange={onChangeMetric}
              />
            )}
            <Graph.ToggleTable
              show={showTable}
              onToggle={() => setShowTable(!showTable)}
            />
          </>
        )}
      </Graph.Actions>
      <Graph.Content>
        {({ width }) =>
          showTable ? (
            <TableData<ChartDatum>
              width={width}
              height={10 * 40 + 80}
              data={
                spaceOptimized && fullEntryData.length > 0
                  ? fullEntryData
                  : dataIterator
              }
              isLoading={isGraphDataLoading}
              headers={tableHeaders}
              selectedKeys={spaceOptimized ? selectedKeys : []}
              onSelectKeys={onSelectKeys}
            />
          ) : isEmpty ? (
            <Graph.EmptyMessage
              message={`No data available ${spaceOptimized ? "for the selected filters. Try changing the filters or audience definition." : ""}`}
            />
          ) : view?.view === "wordcloud" ? (
            <CategoryWorldCloud
              width={width}
              height={chartData.length * 40 + 80}
              category={view.category}
            />
          ) : (
            <HorizontalBarChart
              width={width}
              height={chartData.length * 40 + 80}
              data={chartData}
              metric={metric || "total"}
              labelFormatter={labelFormatter(width)}
            />
          )
        }
      </Graph.Content>
    </Graph>
  );
};

export function getTextWidth(text: string, font: string) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    return 0;
  }

  context.font = font;
  const metrics = context.measureText(text);
  return metrics.width;
}

export default CategoryBarGraphAtom;
