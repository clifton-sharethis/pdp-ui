import { useMemo } from "react";

import Card from "@/components/Card";
import SparklesCheckedIcon from "@/components/SparklesCheckedIcon";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { HistoryItem } from "@/models/HistoryItem";
import {
  ActionName,
  ActionNameIcons,
  hasDeltaContent,
} from "@/models/HistoryItem/Common";

import DataSourceChangeDisplay from "./ActionChangeLog/DataSourceChangeDisplay";
import FiltersChangeDisplay from "./ActionChangeLog/FiltersChangeDisplay";
import KeywordsChangeDisplay from "./ActionChangeLog/KeywordsChangeDisplay";
import PredictorsChangeDisplay from "./ActionChangeLog/PredictorsChangeDisplay";
import TaxonomyAudiencesChangeDisplay from "./ActionChangeLog/TaxonomyAudiencesChangeDisplay";

export interface ActionChangeLogProps {
  entry: HistoryItem;
  badge?: React.ReactNode;
  stackIndicator?: React.ReactNode;
}

export default function ActionChangeLog({
  entry,
  badge,
  stackIndicator,
}: ActionChangeLogProps) {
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
        const action = historyItem.actions.find(
          (a) => a.actionId === actionId
        );
        if (action) {
          return action.name;
        }
      }
    }

    return null;
  }, [actionId, conversation?.history]);

  const { hasAdditions, hasRemovals } = useMemo(
    () => hasDeltaContent(delta),
    [delta]
  );

  // MARK: handlers
  const getActionLabel = (type: "additions" | "removals") => {
    // Special case for datasource - it's a change, not add/remove
    if (actionType === "set_data_source") {
      return "Data Source changed";
    }

    const verb = type === "additions" ? "added" : "removed";

    const labels: Record<ActionName, string> = {
      apply_affinity_purchase_data: "Apply Purchase Based Data",
      apply_model: "Apply Model",
      autoscale_audience: "Autoscale Audience",
      deliver_audience: "Deliver Audience",
      set_keywords: `Keywords ${verb}`,
      set_filters: `Filters ${verb}`,
      set_predictors: `Predictors ${verb}`,
      set_data_source: `Data Source ${verb}`,
      show_insights: "Insights",
      clone_taxonomy_audience: `Taxonomy Audience ${verb}`,
    };

    return labels[actionType!];
  };

  const renderSection = (type: "additions" | "removals") => {
    const deltaSubset = {
      additions: type === "additions" ? delta?.additions : undefined,
      removals: type === "removals" ? delta?.removals : undefined,
    };

    const colorClass =
      type === "additions" ? "text-emerald-700" : "text-red-700";

    const ActionIcon = ActionNameIcons[actionType!];

    return (
      <Card
        key={type}
        variant="outer"
        className="p-0 border-0 bg-transparent"
        headerClassName="px-0"
        label={getActionLabel(type)}
        icon={<ActionIcon className="w-4 h-4" />}
        labelClassName={colorClass}
        iconClassName={colorClass}
        contentClassName="gap-1 px-0"
      >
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
      </Card>
    );
  };

  if (!shouldDisplay || !actionType || (!hasAdditions && !hasRemovals)) {
    return null;
  }

  return (
    <div className="flex justify-start items-start gap-6 max-md:px-4">
      <div className="shrink-0 w-[39px] h-[39px] grid place-items-center">
        <SparklesCheckedIcon className="text-royal" />
      </div>

      <div className="p-4 text-p bg-[#FFFCF3] border border-neutral-400 rounded-2xl max-w-[70%] sm:max-w-[75%] relative flex flex-col gap-5">
        {badge}
        {stackIndicator}
        {hasAdditions && renderSection("additions")}
        {hasRemovals && renderSection("removals")}
      </div>
    </div>
  );
}
