import { useQuery } from "@tanstack/react-query";
import {
  Blend,
  Database,
  ListFilter,
  Loader2,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import AppliedSuggestedPanel from "@/components/AppliedSuggestedPanel";
import Card from "@/components/Card";
import FilterCard from "@/components/FilterCard";
import PredictorCard from "@/components/MLIntelligentFieldContainer";
import PredictorAttributesModal from "@/components/MLIntelligentFieldContainer/PredictorAttributesModal";
import Select from "@/components/Select";
import SparklesIcon from "@/components/SparklesIcon";
import Toggle from "@/components/Toggle";
import { useAuth } from "@/contexts/Auth";
import { useConversationMutation } from "@/hooks/useConversationMutation";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { transformPredictorAttribute } from "@/lib/predictors";
import { API } from "@/lib/services/api";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import { Conversation } from "@/models/Conversation";
import { useOrgDataSourcesQuery } from "@/queries/org-data-sources";

interface AudienceDefinitionProps {
  conversation: Conversation;
  onUpdateAudience: () => void;
}

const AudienceDefinition = ({
  conversation,
  onUpdateAudience,
}: AudienceDefinitionProps) => {
  const { data: tokenData } = useAuth();
  const featureFlags = useOrganizationFeatureFlags();
  const { data: orgDataSources } = useOrgDataSourcesQuery(
    tokenData?.current_organization?._id
  );

  const {
    data: size,
    isFetching: isLoadingSize,
    isError: isSizeError,
  } = useQuery({
    queryKey: [
      "audienceSize",
      conversation._id,
      // Update scale whenever conversation updates keywords
      conversation.history.reduce(
        (acc, cur) =>
          cur.keywordsDiff &&
          (cur.keywordsDiff.added.length > 0 ||
            cur.keywordsDiff.removed.length > 0)
            ? acc + 1
            : acc,
        0 as number
      ),
    ],
    queryFn: () => API.getScale(conversation._id),
    enabled: true,
  });

  const { data: predictorAttributes } = useQuery({
    queryKey: ["predictors"],
    queryFn: () => API.getPredictorAttributes(""),
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });

  const { data: suggestedPredictors } = useQuery({
    queryKey: ["suggested-predictors", conversation._id],
    queryFn: () => {
      if (conversation.audience.predictors?.length) {
        return API.getEnhancedQuery(conversation._id, {
          field: "categories",
          metric: "overindex",
          type: "bar",
        });
      } else {
        return API.getDataSourceInsightsQuery(conversation._id, {
          field: "categories",
          metric: "overindex",
          type: "bar",
        });
      }
    },

    refetchOnWindowFocus: false,
    select: (data) => {
      const filteredSuggested = data?.selectedData?.filter(
        (item) => !conversation?.audience?.predictors?.includes(item)
      );
      return filteredSuggested?.slice(0, 5) || [];
    },
    enabled: !!conversation._id,
  });

  const [isPredictorsModalOpen, setIsPredictorsModalOpen] = useState(false);

  const { mutate, isPending } = useConversationMutation(
    conversation?._id,
    onUpdateAudience
  );

  const handleEdit = async (
    key: string,
    value: string | string[] | boolean
  ) => {
    const newConversation = {
      ...conversation,
      audience: { ...conversation.audience, [key]: value },
    };
    mutate(newConversation);
  };

  const handleEditDataSource = (value: typeof conversation.dataSource) => {
    const newConversation = {
      ...conversation,
      dataSource: value,
    };

    mutate(newConversation);
  };

  const handleAddSuggestedKeyword = (keyword: string) => {
    const newConversation = {
      ...conversation,
      audience: {
        ...conversation.audience,
        keywords: [...(conversation.audience.keywords || []), keyword],
        suggested_keywords: conversation.audience.suggested_keywords!.filter(
          (k) => k !== keyword
        ),
      },
    };

    mutate(newConversation);
  };

  useEffect(() => {
    if (isSizeError) {
      toast.error(
        "There was an issue fetching the audience size. Please reload the page or contact support."
      );
    }
  }, [isSizeError]);

  const hasDataSources = !!(
    featureFlags.data_source_config &&
    tokenData?.current_organization &&
    orgDataSources &&
    orgDataSources.length > 0
  );

  useEffect(() => {
    if (
      !conversation.dataSource ||
      (!conversation.dataSource._id && hasDataSources)
    ) {
      let defaultDataSource = null;
      if (tokenData?.current_organization?.default_data_source) {
        defaultDataSource =
          tokenData?.current_organization?.default_data_source;
      } else {
        defaultDataSource = orgDataSources?.[0];
      }
      if (defaultDataSource) {
        handleEditDataSource(defaultDataSource);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.dataSource, tokenData, hasDataSources]);

  const selectFieldContainerAdjust = "-ml-2 !w-[calc(100%_+_1rem)] -mb-2";

  function handleFilterChange(newFilter?: Record<string, string[]>) {
    const newConversation = {
      ...conversation,
      audience: { ...conversation.audience, filters: newFilter },
    };
    if (newFilter?.countries) {
      newConversation.audience.countries = newFilter.countries;
    } else {
      newConversation.audience.countries = [];
    }
    mutate(newConversation);
  }

  return (
    <div
      data-cy="audience-definition"
      className="flex flex-col h-full md:border-r border-neutral-400 bg-gray-50"
    >
      <div className="relative top-0 mb-12 bg-neutral-500">
        <div className="flex justify-between items-center gap-2 w-[calc(100%-2rem)] mx-4 mt-2 md:mt-4 pb-16 bg-neutral-500">
          <h2 className="text-h5 sb flex items-center gap-2">
            <SlidersHorizontal />
            Audience Definition
          </h2>

          {!isSizeError && (
            <div className="flex gap-2 flex-0 items-center text-p sb">
              {size?.value !== undefined && !isLoadingSize && !isPending ? (
                formatHumanReadableNumber(size.value)
              ) : (
                <Loader2 size={16} className="animate-spin" />
              )}
              <Users size={16} className="inline" />
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <div className="relative space-y-2 -translate-y-24 h-[calc(100%+6rem)] overflow-auto custom-scrollbar px-4 pb-4 scrollbar-none sm:custom-scrollbar">
          <Card contentClassName="flex-row">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2 flex-1">
                <SparklesIcon className="text-royal" />
                <p className="text-h5">Smart definition</p>
              </div>
              <p className="text-small text-neutral-200">
                Let AI define your audience automatically
              </p>
            </div>
            <div className="flex-0">
              <Toggle
                checked={conversation.audience.smart_definition !== false}
                onChange={() => {
                  handleEdit(
                    "smart_definition",
                    conversation.audience.smart_definition === false
                      ? true
                      : false
                  );
                }}
              />
            </div>
          </Card>

          {hasDataSources && (
            <Card
              headerClassName="pb-1"
              label="Data Source"
              icon={<Database size={16} />}
            >
              <Select
                className={selectFieldContainerAdjust}
                name="dataSource"
                value={
                  conversation.dataSource?._id
                    ? conversation.dataSource
                    : undefined
                }
                onChange={handleEditDataSource}
                options={orgDataSources}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                getOptionLabel={(data: any) => {
                  return data.name;
                }}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                getOptionValue={(data: any) => {
                  return data._id;
                }}
                isSearchable
              />
            </Card>
          )}
          <Card
            headerClassName="pr-2"
            contentClassName="px-2 gap-3"
            label="Signals"
            icon={<Blend size={16} />}
            tooltip="Quickly explain what are Signals"
            actions={[
              {
                id: "add",
                label: "Add Signal",
                icon: <ListFilter size={16} />,
              },
            ]}
          >
            <Card
              headerClassName="pr-2"
              variant="inner"
              label="Keywords"
              tooltip="Quickly explain what are Keywords"
              data-cy="keywords-container"
              // actions={[{ id: "add", label: "Autoscale Topics" }]}
            >
              <AppliedSuggestedPanel
                sufix="keywords"
                applied={conversation.audience.keywords?.map((item) => ({
                  value: item,
                }))}
                suggested={conversation.audience.suggested_keywords?.map(
                  (item) => ({ value: item })
                )}
                onAppliedChange={(items) => {
                  handleEdit(
                    "keywords",
                    items.map((item) => item.value)
                  );
                }}
                onSuggestedAdd={handleAddSuggestedKeyword}
              />
            </Card>
            {featureFlags?.predictors === true && (
              <Card
                variant="inner"
                label="Intelligent ML Signals"
                tooltip="Quickly explain what are Intelligent ML"
                data-cy="keywords-container"
                actions={[{ id: "add", label: "Add Predictors" }]}
              >
                <AppliedSuggestedPanel
                  suggestedButtonClassName="w-full"
                  sufix="predictors"
                  applied={conversation.audience.predictors?.map((item) => ({
                    label: transformPredictorAttribute(item),
                    value: item,
                  }))}
                  appliedOptions={predictorAttributes?.map((item) => ({
                    label: item.transformed,
                    value: item.original,
                  }))}
                  suggested={suggestedPredictors?.map((item) => ({
                    label: transformPredictorAttribute(item),
                    value: item,
                  }))}
                  onAppliedChange={(items) => {
                    handleEdit(
                      "predictors",
                      items.map((item) => item.value)
                    );
                  }}
                  onSuggestedAdd={handleAddSuggestedKeyword}
                />
              </Card>
            )}
          </Card>

          {featureFlags?.predictors === true && (
            <PredictorCard
              onConfirm={handleEdit}
              predictors={conversation?.audience?.predictors || []}
              conversationId={conversation._id}
            />
          )}

          <FilterCard
            value={conversation.audience.filters}
            onChange={handleFilterChange}
          />
        </div>
      </div>
      {isPredictorsModalOpen && (
        <PredictorAttributesModal
          predictors={predictorAttributes?.map((item) => item.original)}
          onConfirm={handleEdit}
          open={isPredictorsModalOpen}
          onOpenChange={setIsPredictorsModalOpen}
        />
      )}
    </div>
  );
};

export default AudienceDefinition;
