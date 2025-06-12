import { useQuery } from "@tanstack/react-query";
import {
  Database,
  Hash,
  Loader2,
  Plus,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";

import Card from "@/components/Card";
import FieldCard from "@/components/FieldCard";
import FilterEditorCard from "@/components/FilterEditorCard";
import PredictorCard from "@/components/MLIntelligentFieldContainer";
import Select from "@/components/Select";
import SelectMultiFreeform from "@/components/SelectMultiFreeform";
import SparklesIcon from "@/components/SparklesIcon";
import Toggle from "@/components/Toggle";
import { useAuth } from "@/contexts/Auth";
import { useConversationMutation } from "@/hooks/useConversationMutation";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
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

  // const {
  //   data: similarKeyWords,
  //   isFetching: isLoadingSimilarKeyWords,
  //   isError: isSimilarError,
  // } = useQuery({
  //   queryKey: [
  //     "similarKeywords",
  //     conversation.audience.keywords,
  //   ],
  //   queryFn: () => API.fetchSimilarKeywords(conversation.audience.keywords || []),
  //   enabled: (conversation?.audience?.keywords ?? []).length > 0,
  // });

  // console.log("similarKeyWords", similarKeyWords); 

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

  // const fetchSuggestedSimilarKeywords = () => { 
  //   const suggestedKeywords: string[] = [];
  //   if (conversation?.audience?.suggested_keywords && conversation?.audience?.suggested_keywords?.length > 0) {
  //     suggestedKeywords.push(...conversation.audience.suggested_keywords);
  //   }

  //   // if (similarKeyWords && similarKeyWords.length > 0) {
  //   //   suggestedKeywords.push(...similarKeyWords);
  //   // }
  //   return suggestedKeywords;
  // }

  // const suggestedSimilarKeywords = fetchSuggestedSimilarKeywords();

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
          <Card>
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
            <FieldCard
              className="[&>label>*:first-child]:mb-1"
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
            </FieldCard>
          )}

          <FieldCard
            label="Keywords"
            icon={<Hash size={16} />}
            data-cy="keywords-container"
          >
            <div className="flex flex-col gap-2">
              <SelectMultiFreeform
                className={selectFieldContainerAdjust}
                name="keywords"
                freeform
                options={undefined}
                value={conversation.audience.keywords}
                onValueChange={(val) => {
                  // @ts-expect-error TODO: Fix Value type and select field
                  handleEdit("keywords", val);
                }}
              />
              {/* {suggestedSimilarKeywords &&
                suggestedSimilarKeywords.length > 0 && (
                  <>
                    <hr className="mt-2 mb-1 border-t border-neutral-400" />
                    <h3 className="text-p  mb-1">Similar suggested keywords</h3>
                    <div
                      className="flex gap-2 flex-wrap pb-1"
                      data-cy="suggested-keywords"
                    >
                      {suggestedSimilarKeywords.map(
                        (keyword) => (
                          <button
                            className="px-2 py-1 rounded-md flex items-center gap-1 bg-yellow-200 hover:bg-yellow-100/50"
                            key={keyword}
                            onClick={() => handleAddSuggestedKeyword(keyword)}
                          >
                            <span className="text-small">{keyword}</span>
                            <Plus size={14} />
                          </button>
                        )
                      )}
                    </div>
                  </>
                )} */}
            </div>
          </FieldCard>

          {featureFlags?.predictors === true && (
            <PredictorCard
              onConfirm={handleEdit}
              predictors={conversation?.audience?.predictors || []}
              conversationId={conversation._id}
            />
          )}

          <FilterEditorCard
            value={conversation.audience.filters}
            onChange={handleFilterChange}
          />
        </div>
      </div>
    </div>
  );
};

export default AudienceDefinition;
