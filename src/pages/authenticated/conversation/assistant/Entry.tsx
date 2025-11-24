import { Transition } from "@headlessui/react";
import { useMemo } from "react";

import SparklesCheckedIcon from "@/components/SparklesCheckedIcon";
import { scaleOpacitySlow } from "@/lib/transitions";
import { HistoryItem } from "@/models/HistoryItem";
import {
  isBarGraph,
  isCategoryBarGraph,
  isCategoryPieGraph,
  isDataError,
  isDemographicsGraph,
  isLineGraph,
  isPieGraph,
  isShowGraph,
  isSubISOGraph,
  isWorldMapGraph,
} from "@/models/HistoryItem/Graph";

import BarGraphAtom from "./atoms/BarGraphAtom";
import CategoryBarGraphAtom from "./atoms/CategoryBarGraphAtom";
import DemographicsAtom from "./atoms/DemographicsAtom";
import GeoMapGraphAtom from "./atoms/GeoMapGraphAtom";
import LineGraphAtom from "./atoms/LineGraphAtom";
import PieGraphAtom from "./atoms/PieGraphAtom";
import TextAtom from "./atoms/TextAtom";
import USStatesGraphAtom from "./atoms/USStatesGraphAtom";

export function Entry(entry: HistoryItem) {
  const isFirstMessage =
    !entry.thread && entry.historyIndex === "0" && entry.role === "assistant";
  const MessageComponent = useMemo(
    () => !isShowGraph(entry) && <TextAtom {...entry} />,
    [entry]
  );

  const DiffComponent = useMemo(() => {
    if (
      !entry.keywordsDiff ||
      (!entry.keywordsDiff.added.length && !entry.keywordsDiff.removed.length)
    )
      return null;

    return (
      <div className="p-4 text-p bg-yellow-300 border border-neutral-400 rounded-xl w-full pr-8 relative flex flex-col gap-3">
        <SparklesCheckedIcon className="absolute top-2 right-2 text-royal" />
        {entry.keywordsDiff.added.length > 0 && (
          <div className="flex gap-2 max-md:flex-wrap">
            <span className="text-p shrink-0 mt-0.5">Keywords applied:</span>
            <div className="inline-flex flex-wrap gap-1.5">
              {entry.keywordsDiff.added.map((keyword) => (
                <span
                  key={keyword}
                  className="bg-neutral-500 rounded px-2 py-1 text-small sb text-neutral-200"
                >
                  {keyword}
                </span>
              ))}
            </div>
          </div>
        )}
        {entry.keywordsDiff.removed.length > 0 && (
          <div className="flex gap-2">
            <span className="text-p shrink-0 mt-0.5">Keywords removed:</span>
            <div className="inline-flex flex-wrap gap-1.5">
              {entry.keywordsDiff.removed.map((keyword) => (
                <span
                  key={keyword}
                  className="bg-neutral-500 rounded px-2 py-1 text-small sb text-neutral-200"
                >
                  {keyword}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }, [entry]);

  const GraphComponent = useMemo(() => {
    if (isShowGraph(entry)) {
      if (isDataError(entry.graph) || !entry.graph.data) {
        return (
          <div className="p-4 text-p bg-red-50 border border-red-600 rounded-md w-full">
            There was an error trying to get your data, please try again or
            contact support.
          </div>
        );
      }

      if (isLineGraph(entry.graph)) {
        return (
          <LineGraphAtom {...entry.graph} historyIndex={entry.historyIndex} />
        );
      }

      if (isCategoryBarGraph(entry.graph)) {
        return (
          <CategoryBarGraphAtom
            {...entry.graph}
            historyIndex={entry.historyIndex}
          />
        );
      }

      if (isCategoryPieGraph(entry.graph)) {
        return (
          <CategoryBarGraphAtom
            {...entry.graph}
            type="bar"
            historyIndex={entry.historyIndex}
          />
        );
      }

      if (isBarGraph(entry.graph)) {
        return (
          <BarGraphAtom {...entry.graph} historyIndex={entry.historyIndex} />
        );
      }

      if (isSubISOGraph(entry.graph)) {
        return (
          <USStatesGraphAtom
            {...entry.graph}
            historyIndex={entry.historyIndex}
          />
        );
      }

      if (isPieGraph(entry.graph)) {
        return (
          <PieGraphAtom {...entry.graph} historyIndex={entry.historyIndex} />
        );
      }

      if (isWorldMapGraph(entry.graph)) {
        return (
          <GeoMapGraphAtom {...entry.graph} historyIndex={entry.historyIndex} />
        );
      }

      if (isDemographicsGraph(entry.graph)) {
        return (
          <DemographicsAtom
            {...entry.graph}
            historyIndex={entry.historyIndex}
          />
        );
      }

      return null;
    }
    return null;
  }, [entry]);

  // don't render hidden entries
  if ("hidden" in entry && entry.hidden === true) {
    return null;
  }

  if (!isFirstMessage) {
    return (
      <Transition
        show
        appear
        className="flex flex-col gap-4 mt-2"
        {...scaleOpacitySlow}
      >
        {MessageComponent}
        {DiffComponent}
        {GraphComponent}
      </Transition>
    );
  }

  return (
    <li className="flex flex-col gap-4 mt-2">
      {MessageComponent}
      {DiffComponent}
      {GraphComponent}
    </li>
  );
}
