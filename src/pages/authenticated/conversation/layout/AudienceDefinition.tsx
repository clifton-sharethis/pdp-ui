import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Database,
  Filter,
  Hash,
  ListFilterPlus,
  Loader2,
  Plus,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import Card from "@/components/Card";
import Checkbox from "@/components/Checkbox";
import EditorCard from "@/components/EditorCard";
import FieldCard from "@/components/FieldCard";
import PopoverMenuPanel from "@/components/PopoverMenuPanel";
import Select from "@/components/Select";
import SelectMultiFreeform from "@/components/SelectMultiFreeform";
import SparklesIcon from "@/components/SparklesIcon";
import Toggle from "@/components/Toggle";
import { useAuth } from "@/contexts/Auth";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { API } from "@/lib/services/api";
import {
  countryIsoA2ToName,
  formatHumanReadableNumber,
} from "@/lib/valueFormatters";
import filters from "@/mock-data/filters";
import { countries } from "@/models/Audience/constants";
import { Conversation } from "@/models/Conversation";
import { getConversationQueryKey } from "@/queries/conversation";
import { useOrgDataSourcesQuery } from "@/queries/org-data-sources";

interface AudienceDefinitionProps {
  conversation: Conversation;
  onUpdateAudience: () => void;
}

const AudienceDefinition = ({
  conversation,
  onUpdateAudience,
}: AudienceDefinitionProps) => {
  const queryClient = useQueryClient();
  const { data: tokenData } = useAuth();
  const feautureFlags = useOrganizationFeatureFlags();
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

  const { mutate, isPending } = useMutation({
    mutationFn: (newConversation: Conversation) =>
      API.updateConversation(conversation._id, newConversation),
    mutationKey: ["conversation", conversation._id],
    onMutate: (newConversation) => {
      const oldConversation = queryClient.getQueryData<Conversation>(
        getConversationQueryKey(conversation._id)
      );

      queryClient.setQueryData(
        getConversationQueryKey(conversation._id),
        newConversation
      );

      return { oldConversation, newConversation };
    },
    onError: (_, __, context) => {
      queryClient.setQueryData(
        getConversationQueryKey(conversation._id),
        context?.oldConversation
      );
      toast.error("There was an issue updating the audience definition.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["audienceSize", conversation._id],
      });
      queryClient.invalidateQueries({
        queryKey: getConversationQueryKey(conversation._id),
      });
      onUpdateAudience();
    },
    retry: 3,
  });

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
    feautureFlags.data_source_config &&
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

  const [filter, setFilter] = useState<Record<string, string[]>>({});
  const [selectedFilterType, setSelectedFilterType] = useState<string>();
  const [filterTypeSearch, setFilterTypeSearch] = useState<string>("");

  function handleFilterEnumChange(
    key: string,
    value: string,
    action: "add" | "remove"
  ) {
    console.log({ key, value, action });
    const newFilter = { ...filter };

    const prevValue = newFilter[key];
    if (action === "add") {
      if (!prevValue) {
        newFilter[key] = [value];
      } else if (Array.isArray(prevValue)) {
        newFilter[key] = [...prevValue, value];
      }
    } else if (action === "remove") {
      if (Array.isArray(prevValue)) {
        newFilter[key] = prevValue.filter((v: string) => v !== value);
        if (newFilter[key].length === 0) {
          delete newFilter[key];
        }
      }
    }
    setFilter(newFilter);
  }

  console.log({ filter, filterTypeSearch });
  return (
    <div
      data-cy="audience-definition"
      className="flex flex-col h-full md:border-r border-neutral-400 bg-gray-50"
    >
      <div className="flex justify-between items-center gap-2 mb-12 bg-neutral-500 px-4 pt-2 md:pt-4 pb-16 relative">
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

      <div className=" flex-1 min-h-0">
        <div className="relative space-y-2 -translate-y-24 h-[calc(100%+6rem)] overflow-auto custom-scrollbar px-4 pb-4">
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
              {conversation.audience.suggested_keywords &&
                conversation.audience.suggested_keywords.length > 0 && (
                  <>
                    <hr className="mt-2 mb-1 border-t border-neutral-400" />
                    <h3 className="text-p  mb-1">Similar suggested keywords</h3>
                    <div
                      className="flex gap-2 flex-wrap pb-1"
                      data-cy="suggested-keywords"
                    >
                      {conversation.audience.suggested_keywords.map(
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
                )}
            </div>
          </FieldCard>

          <EditorCard
            label="Filters"
            icon={<Filter size={16} />}
            tooltip="Add filters to your audience"
            actions={[
              {
                id: "add-filter",
                label: "Add Filter",
                icon: <ListFilterPlus size={16} />,
                wrapper: (children) => (
                  <PopoverMenuPanel
                    className="h-[400px]"
                    trigger={children}
                    search={filterTypeSearch}
                    onSearchChange={setFilterTypeSearch}
                    options={filters
                      .filter((f) =>
                        f.category.key
                          .toLowerCase()
                          .includes(filterTypeSearch.toLowerCase())
                      )
                      .map((filterSchema) => ({
                        label: filterSchema.category.label,
                        value: filterSchema.category.key,
                        count: filter?.[filterSchema.category.key!]?.length,
                        disabled: filterSchema?.values?.length === 0,
                        render: ({ value: filterKey }) => (
                          <div className="flex flex-col items-start gap-4 pb-8">
                            {filters
                              .find((f) => f.category.key === filterKey)
                              ?.values.map((option) => {
                                let label;
                                let value;

                                if (typeof option === "string") {
                                  value = option;
                                  label = option;
                                } else {
                                  value = option.name;
                                  label = option.label;
                                }

                                return (
                                  <Checkbox
                                    className="select-none"
                                    label={label}
                                    checked={filter?.[filterKey!]?.includes(
                                      value
                                    )}
                                    onChange={(e) =>
                                      handleFilterEnumChange(
                                        filterKey!,
                                        value,
                                        e.target.checked ? "add" : "remove"
                                      )
                                    }
                                  />
                                );
                              })}
                          </div>
                        ),
                      }))}
                    value={selectedFilterType}
                    onChange={setSelectedFilterType}
                  />
                ),
              },
            ]}
          >
            <p className="text-sm text-gray-500">No Filters</p>
          </EditorCard>

          <FieldCard label="Countries (legacy)">
            <SelectMultiFreeform
              className={selectFieldContainerAdjust}
              options={countries.map((country) => ({
                label: country,
                value: country,
                type: "select-option" as const,
              }))}
              value={conversation.audience.countries}
              chipsTransformer={(value) => countryIsoA2ToName(`${value}`)}
              allValue="Global"
              // @ts-expect-error TODO: Fix Value type and select field
              onValueChange={(val) => handleEdit("countries", val)}
            />
          </FieldCard>
        </div>
      </div>
    </div>
  );
};

export default AudienceDefinition;
