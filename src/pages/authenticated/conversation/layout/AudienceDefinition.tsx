import { Database, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";

import AudienceSize from "@/components/AudienceSize";
import Card from "@/components/Card";
import FilterCard from "@/components/FilterCard";
import Select from "@/components/Select";
import SmartDefinitionToggle from "@/components/SmartDefinitionToggle";
import TaxonomyAudienceMergeDialog from "@/components/TaxonomyAudienceMergeDialog";
import TaxonomyNodePicker, {
  SelectedTaxonomyNode,
} from "@/components/TaxonomyNodePicker";
import { useAuth } from "@/contexts/Auth";
import { useConversationMutation } from "@/hooks/useConversationMutation";
import { useIsPublicTaxonomy } from "@/hooks/useIsPublicTaxonomy";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { API } from "@/lib/services/api";
import { Audience } from "@/models/Audience";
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
  const { isPublicTaxonomy } = useIsPublicTaxonomy();
  const { data: orgDataSources } = useOrgDataSourcesQuery(
    tokenData?.current_organization?._id
  );

  const { mutate } = useConversationMutation(
    conversation?._id,
    onUpdateAudience
  );

  const [mergeModalState, setMergeModalState] = useState<{
    isOpen: boolean;
    taxonomyAudience: Audience | null;
  }>({
    isOpen: false,
    taxonomyAudience: null,
  });

  const handleEditAudience = async (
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

  function handleTaxonomySelection(value: SelectedTaxonomyNode | null) {
    if (!value || !value.taxonomyId || !value.nodeId) return;

    const { taxonomyId, nodeId } = value;
    API.getConversationFromTaxonomyNode(taxonomyId, nodeId)
      .then((taxonomyConversation) => {
        setMergeModalState({
          isOpen: true,
          taxonomyAudience: taxonomyConversation.audience,
        });
      })
      .catch((error) => {
        console.error("Failed to fetch taxonomy conversation:", error);
      });
  }

  const mergeAudiences = (
    currentAudience: Audience,
    taxonomyAudience: Audience
  ): Audience => {
    const currentKeywords = new Set(currentAudience.keywords || []);
    const taxonomyKeywords = taxonomyAudience.keywords || [];
    const mergedKeywords = [
      ...(currentAudience.keywords || []),
      ...taxonomyKeywords.filter((keyword) => !currentKeywords.has(keyword)),
    ];

    const currentFilters = currentAudience.filters || {};
    const taxonomyFilters = taxonomyAudience.filters || {};
    const mergedFilters = { ...currentFilters };

    Object.entries(taxonomyFilters).forEach(([filterKey, filterValues]) => {
      const currentValues = new Set(mergedFilters[filterKey] || []);
      const newValues = filterValues.filter(
        (value) => !currentValues.has(value)
      );

      if (newValues.length > 0) {
        mergedFilters[filterKey] = [
          ...(mergedFilters[filterKey] || []),
          ...newValues,
        ];
      }
    });

    const mergedCountries = currentAudience.countries || [];
    if (taxonomyAudience.countries && taxonomyAudience.countries.length > 0) {
      const currentCountriesSet = new Set(mergedCountries);
      const newCountries = taxonomyAudience.countries.filter(
        (country) => !currentCountriesSet.has(country)
      );
      mergedCountries.push(...newCountries);
    }

    return {
      ...currentAudience,
      keywords: mergedKeywords,
      filters: mergedFilters,
      countries: mergedCountries,
    };
  };

  const handleMergeConfirm = (
    selectedKeywords: string[],
    selectedFilters: Record<string, string[]>
  ) => {
    const currentAudience = conversation.audience;

    const mergedKeywords = [
      ...(currentAudience.keywords || []),
      ...selectedKeywords,
    ];

    const mergedFilters = { ...(currentAudience.filters || {}) };
    Object.entries(selectedFilters).forEach(([filterKey, filterValues]) => {
      if (filterValues.length > 0) {
        mergedFilters[filterKey] = [
          ...(mergedFilters[filterKey] || []),
          ...filterValues,
        ];
      }
    });

    const mergedAudience = {
      ...currentAudience,
      keywords: mergedKeywords,
      filters: mergedFilters,
    };

    const newConversation = {
      ...conversation,
      audience: mergedAudience,
    };
    mutate(newConversation);
  };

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
    <>
      <TaxonomyAudienceMergeDialog
        open={mergeModalState.isOpen}
        currentAudience={conversation.audience}
        taxonomyAudience={mergeModalState.taxonomyAudience || { name: "" }}
        onSubmit={handleMergeConfirm}
        onOpenChange={(open) => {
          if (!open) {
            setMergeModalState({ isOpen: false, taxonomyAudience: null });
          }
        }}
      />

      <div
        data-cy="audience-definition"
        className="flex flex-col h-full md:border-r border-neutral-400 bg-gray-50"
      >
        <div className="relative top-0 mb-12 bg-neutral-500">
          <div className="flex justify-between items-center gap-2 w-[calc(100%-1rem)] ml-4 mt-2 md:mt-4 pb-12 bg-neutral-500">
            <h2 className="text-h5 sb flex items-center gap-2">
              <SlidersHorizontal />
              Audience Definition
            </h2>

            <div className="text-p sb bg-white rounded-l-2xl flex flex-row items-center gap-4 pl-4 pr-3 py-0">
              <AudienceSize />
              <div className="h-6 border-l border-gray-400" />
              <SmartDefinitionToggle
                checked={conversation.audience.smart_definition !== false}
                onCheckedChange={() => {
                  handleEditAudience(
                    "smart_definition",
                    conversation.audience.smart_definition === false
                      ? true
                      : false
                  );
                }}
              />
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0">
          <div className="relative space-y-2 -translate-y-20 h-[calc(100%+6rem)] overflow-y-scroll custom-scrollbar px-4 pr-2 pb-4 scrollbar-none sm:custom-scrollbar">
            <div className="flex flex-row items-center gap-2 h-14">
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
                    isDisabled={isPublicTaxonomy}
                  />
                </Card>
              )}
              {!conversation?.taxonomy?._id && (
                <TaxonomyNodePicker onPick={handleTaxonomySelection} />
              )}
            </div>

            <SignalsCard />

            <FilterCard
              value={conversation.audience.filters}
              onChange={handleFilterChange}
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default AudienceDefinition;
