import { useMemo } from "react";

import SparklesCheckedIcon from "@/components/SparklesCheckedIcon";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { HistoryItem } from "@/models/HistoryItem";
import { ActionName, ActionNameIcons } from "@/models/HistoryItem/Common";

import DataSourceChangeDisplay from "./ActionChangeLog/DataSourceChangeDisplay";
import FiltersChangeDisplay from "./ActionChangeLog/FiltersChangeDisplay";
import KeywordsChangeDisplay from "./ActionChangeLog/KeywordsChangeDisplay";
import PredictorsChangeDisplay from "./ActionChangeLog/PredictorsChangeDisplay";
import TaxonomyAudiencesChangeDisplay from "./ActionChangeLog/TaxonomyAudiencesChangeDisplay";

export interface ActionChangeLogProps {
  entry: HistoryItem;
}

export default function ActionChangeLog({ entry }: ActionChangeLogProps) {
  const { delta, actionId, displayThreads, thread } = entry;
  const currentThread = thread || "main";

  const { data: conversation } = useCurrentConversation();

  // MARK: memos
  const shouldDisplay = useMemo(() => {
    if (!displayThreads || displayThreads.length === 0) {
      return false;
    }
    return displayThreads.includes(currentThread);
  }, [displayThreads, currentThread]);

  const actionType = useMemo(() => {
    if (!actionId || !conversation?.history) {
      return null;
    }

    for (const historyItem of conversation.history) {
      if (historyItem.actions) {
        const action = historyItem.actions.find((a) => a.actionId === actionId);
        if (action) {
          return action.name;
        }
      }
    }

    return null;
  }, [actionId, conversation?.history]);

  const hasAdditions = useMemo(
    () =>
      delta.additions &&
      ((Array.isArray(delta.additions) && delta.additions.length > 0) ||
        (typeof delta.additions === "object" &&
          Object.keys(delta.additions).length > 0)),
    [delta.additions]
  );

  const hasRemovals = useMemo(
    () =>
      delta.removals &&
      ((Array.isArray(delta.removals) && delta.removals.length > 0) ||
        (typeof delta.removals === "object" &&
          Object.keys(delta.removals).length > 0)),
    [delta.removals]
  );

  // MARK: handlers
  const getActionLabel = (type: "additions" | "removals") => {
    // Special case for datasource - it's a change, not add/remove
    if (actionType === "set_data_source") {
      return "Data Source changed";
    }

    const verb = type === "additions" ? "added" : "removed";

    const labels: Record<ActionName, string> = {
      set_keywords: `Keywords ${verb}`,
      set_filters: `Filters ${verb}`,
      set_predictors: `Predictors ${verb}`,
      set_data_source: `Data Source ${verb}`,
      show_insights: `Insights ${verb}`,
      clone_taxonomy_audience: `Taxonomy Audience ${verb}`,
    };

    return labels[actionType!];
  };

  const renderChangeLog = (type: "additions" | "removals") => {
    const deltaSubset = {
      additions: type === "additions" ? delta.additions : undefined,
      removals: type === "removals" ? delta.removals : undefined,
    };

    const titleColor =
      type === "additions" ? "text-emerald-700" : "text-red-700";

    const ActionIcon = ActionNameIcons[actionType!];

    return (
      <div className="flex justify-start items-start gap-6 max-md:px-4">
        <div className="shrink-0 w-[39px] h-[39px] grid place-items-center">
          <SparklesCheckedIcon className="text-royal" />
        </div>

        <div className="p-4 text-p bg-[#FFFCF3] border border-neutral-400 rounded-2xl max-w-[70%] sm:max-w-[75%] relative flex flex-col gap-3">
          <div className={`flex items-center gap-2 ${titleColor}`}>
            <ActionIcon className="w-4 h-4" />
            <span className="font-semibold text-small">
              {getActionLabel(type)}
            </span>
          </div>

          {actionType === "set_keywords" && (
            <KeywordsChangeDisplay delta={deltaSubset} />
          )}
          {actionType === "set_filters" && (
            <FiltersChangeDisplay delta={deltaSubset} />
          )}
          {actionType === "set_predictors" && (
            <PredictorsChangeDisplay delta={deltaSubset} />
          )}
          {actionType === "clone_taxonomy_audience" && (
            <TaxonomyAudiencesChangeDisplay delta={deltaSubset} />
          )}
          {actionType === "set_data_source" && (
            <DataSourceChangeDisplay delta={deltaSubset} />
          )}
        </div>
      </div>
    );
  };

  if (!shouldDisplay || !actionType || (!hasAdditions && !hasRemovals)) {
    return null;
  }

  return (
    <>
      {hasAdditions && renderChangeLog("additions")}
      {hasRemovals && renderChangeLog("removals")}
    </>
  );
}
