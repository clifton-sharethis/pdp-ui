import { Database, Network, SlidersHorizontal } from "lucide-react";
import { useEffect } from "react";

import AudienceSize from "@/components/AudienceSize";
import Card from "@/components/Card";
import FilterCard from "@/components/FilterCard";
import Select from "@/components/Select";
import TaxonomyNodeSelector, {
  SelectedTaxonomyNode,
} from "@/components/TaxonomyNodeSelector";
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

  function handleTaxonomyNodeChange(value: SelectedTaxonomyNode | null) {
    const newConversation = value
      ? {
          ...conversation,
          taxonomy: {
            _id: value.taxonomyId || null,
            nodeId: value.nodeId || null,
          },
        }
      : {
          ...conversation,
          taxonomy: { _id: null, nodeId: null },
        };
    mutate(newConversation);
  }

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
        <div className="flex justify-between items-center gap-2 w-[calc(100%-2rem)] mx-4 mt-2 md:mt-4 pb-12 bg-neutral-500">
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
        <div className="relative space-y-2 -translate-y-20 h-[calc(100%+6rem)] overflow-y-scroll custom-scrollbar px-4 pr-2 pb-4 scrollbar-none sm:custom-scrollbar">
          <div className="flex flex-row items-center gap-2">
            {hasDataSources && (
              <Card
                className="p-2 flex-1 min-w-0"
                contentClassName="pl-2 pr-0 flex flex-row items-center gap-1"
              >
                <Database size={24} className="text-royal" />
                <Select
                  name="dataSource"
                  menu={{ width: "495px" }}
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
              className="p-4 flex-1 min-w-0"
              contentClassName="pl-1 pr-0 flex flex-row items-center gap-4"
            >
              <Network size={20} className="text-royal" />
              <TaxonomyNodeSelector
                value={{
                  taxonomyId: conversation?.taxonomy?._id,
                  nodeId: conversation?.taxonomy?.nodeId,
                }}
                onChange={handleTaxonomyNodeChange}
              />
            </Card>
          </div>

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
