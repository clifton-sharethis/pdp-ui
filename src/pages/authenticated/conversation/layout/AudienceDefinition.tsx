import { Database, Network, SlidersHorizontal } from "lucide-react";
import { useEffect } from "react";

import AudienceSize from "@/components/AudienceSize";
import Card from "@/components/Card";
import FilterCard from "@/components/FilterCard";
import Select from "@/components/Select";
import SparklesIcon from "@/components/SparklesIcon";
import TaxonomyAudienceSelect from "@/components/TaxonomyAudienceSelect";
import Toggle from "@/components/Toggle";
import { useAuth } from "@/contexts/Auth";
import { useConversationMutation } from "@/hooks/useConversationMutation";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { Conversation } from "@/models/Conversation";
import { useOrgDataSourcesQuery } from "@/queries/org-data-sources";

import SignalsCard from "../../signals/SignalsCard";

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

  const { mutate } = useConversationMutation(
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

          <span className="text-p sb">
            <AudienceSize />
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <div className="relative space-y-2 -translate-y-24 h-[calc(100%+6rem)] overflow-y-scroll custom-scrollbar px-4 pr-2 pb-4 scrollbar-none sm:custom-scrollbar">
          <div className="flex flex-row items-center gap-2">
            <Card
              className="p-2"
              contentClassName="px-2 flex flex-row items-center gap-1"
            >
              <Database size={24} className="text-royal" />
              <Select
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
            <Card
              className="p-2"
              contentClassName="px-2 flex flex-row items-center gap-1"
            >
              <Network size={24} className="text-royal" />
              <TaxonomyAudienceSelect />
            </Card>
            <Card
              className="p-2"
              contentClassName="px-2 flex flex-row items-center gap-1"
            >
              <Database size={24} className="text-royal" />
              <Select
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
          </div>

          <Card contentClassName="flex-row">
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-1 mb-2">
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
              label="Data Source"
              icon={<Database size={16} />}
              contentClassName="mt-0"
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

          <SignalsCard />

          <FilterCard
            value={conversation.audience.filters}
            onChange={handleFilterChange}
          />
        </div>
      </div>
    </div>
  );
};

export default AudienceDefinition;
