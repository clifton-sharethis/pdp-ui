import { useQueryClient } from "@tanstack/react-query";
import { Database, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import AudienceSize from "@/components/AudienceSize";
import Card from "@/components/Card";
import FilterCard from "@/components/FilterCard";
import LookaLikeModalCard from "@/components/LookaLikeModalCard";
import PurchaseBasedDataCard from "@/components/PurchaseBasedDataCard";
import Select from "@/components/Select";
import SmartDefinitionToggle from "@/components/SmartDefinitionToggle";
import TaxonomyAudienceMergeDialog from "@/components/TaxonomyAudienceMergeDialog";
import TaxonomyNodePicker, {
  SelectedTaxonomyNode,
} from "@/components/TaxonomyNodePicker";
import { useApplyConversationChanges } from "@/hooks/useApplyConversationChanges";
import { useCurrentConversationMutation } from "@/hooks/useCurrentConversationMutation";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { useIsCurrentAudiencePublicTaxonomy } from "@/hooks/useIsCurrentAudiencePublicTaxonomy";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { useRefreshConversation } from "@/hooks/useRefreshConversation";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import {
  Audience,
  AudienceFilters,
  LookaLikeModel,
  PurchaseBasedData,
} from "@/models/Audience";
import { Conversation } from "@/models/Conversation";
import SignalsCard from "@/pages/authenticated/signals/SignalsCard";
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
  // MARK: resources
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // MARK: stores
  const { data: organizationData } = useCurrentOrganization();
  const featureFlags = useOrganizationFeatureFlags();
  const { isPublicTaxonomy } = useIsCurrentAudiencePublicTaxonomy();

  // MARK: state
  const [mergeModalState, setMergeModalState] = useState<{
    isOpen: boolean;
    taxonomyAudience: Audience | null;
  }>({
    isOpen: false,
    taxonomyAudience: null,
  });

  const queryClient = useQueryClient();

  // MARK: queries
  const { data: orgDataSources } = useOrgDataSourcesQuery(
    organizationData?.organization?._id
  );

  // MARK: mutations
  const { mutate } = useCurrentConversationMutation(onUpdateAudience);
  const refreshConversation = useRefreshConversation();
  const { applyChanges } = useApplyConversationChanges();

  const hasDataSources = !!(
    featureFlags.data_source_config &&
    organizationData?.organization &&
    orgDataSources &&
    orgDataSources.length > 0
  );

  const showTaxonomyPicker =
    !conversation?.taxonomy?._id &&
    !!organizationData?.organization?.taxonomyFeatures?.enabled;

  // MARK: effects
  useEffect(
    function setDefaultDataSourceWhenMissing() {
      if (
        !conversation.dataSource ||
        (!conversation.dataSource._id && hasDataSources)
      ) {
        let defaultDataSource = null;
        if (organizationData?.organization?.defaultDataSource) {
          defaultDataSource = organizationData?.organization?.defaultDataSource;
        } else {
          defaultDataSource = orgDataSources?.[0];
        }
        if (defaultDataSource) {
          handleEditDataSource(defaultDataSource);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [conversation.dataSource, organizationData, hasDataSources]
  );

  useEffect(
    function autoscrollToBottomWhenFiltersChange() {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({
          top: scrollContainerRef.current.scrollHeight,
          behavior: "smooth",
        });
      }
    },
    [conversation.audience.filters]
  );

  // MARK: handlers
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

  const handleMergeConfirm = async (
    selectedKeywords: string[],
    selectedFilters: Record<string, string[]>
  ) => {
    const currentAudience = conversation.audience;

    // Filters via full-replace (same pattern as handleFilterChange)
    const hasFilters = Object.values(selectedFilters).some(
      (v) => v.length > 0
    );
    if (hasFilters) {
      const mergedFilters = { ...(currentAudience.filters || {}) };
      Object.entries(selectedFilters).forEach(([key, values]) => {
        if (values.length > 0) {
          mergedFilters[key] = [...(mergedFilters[key] || []), ...values];
        }
      });
      mutate({
        ...conversation,
        audience: { ...currentAudience, filters: mergedFilters },
      });
    }

    // Keywords via /apply (same pattern as KeywordsCard & assistant)
    if (selectedKeywords.length > 0) {
      try {
        await applyChanges({
          thread: "keywords",
          delta: { additions: selectedKeywords },
        });
      } catch (error) {
        console.error("Failed to apply taxonomy keywords:", error);
      }
    }
  };

  function handleFilterChange(newFilter?: AudienceFilters) {
    const newConversation = {
      ...conversation,
      audience: { ...conversation.audience, filters: newFilter },
    };
    if (newFilter?.countries) {
      newConversation.audience.countries = newFilter.countries as string[];
    } else {
      newConversation.audience.countries = [];
    }
    mutate(newConversation);
  }

  function handleLookalikeModelChange(newModels?: LookaLikeModel[]) {
    const newConversation = {
      ...conversation,
      audience: { ...conversation.audience, models: newModels },
    };

    mutate(newConversation);
  }

  function handlePurchaseBasedDataChange(newValue?: PurchaseBasedData) {
    const oldPbd = conversation.audience.purchase_based_data;
    const categories = ["brands", "categories", "lifestyles"] as const;

    const additions: Record<string, string[]> = {};
    const removals: Record<string, string[]> = {};

    for (const cat of categories) {
      const oldItems = oldPbd?.[cat] ?? [];
      const newItems = newValue?.[cat] ?? [];
      const added = newItems.filter((v) => !oldItems.includes(v));
      const removed = oldItems.filter((v) => !newItems.includes(v));
      if (added.length > 0) additions[cat] = added;
      if (removed.length > 0) removals[cat] = removed;
    }

    const hasDelta =
      Object.keys(additions).length > 0 || Object.keys(removals).length > 0;

    // Optimistic cache update (no updateConversation call)
    const newConversation = {
      ...conversation,
      audience: { ...conversation.audience, purchase_based_data: newValue },
    };
    queryClient.setQueryData(
      getConversationQueryKey(conversation._id),
      newConversation
    );

    if (hasDelta) {
      API.applyConversationAction(conversation._id, {
        thread: "purchase_based_data",
        delta: { additions, removals },
      }).then(() => refreshConversation(conversation._id));
    }
  }

  // MARK: render
  return (
    <>
      <TaxonomyAudienceMergeDialog
        open={mergeModalState.isOpen}
        currentAudience={conversation.audience}
        taxonomyAudience={
          mergeModalState.taxonomyAudience ?? conversation.audience
        }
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
        {/*
        MARK: Header
        */}
        <div
          className={cn(
            "relative flex-shrink-0 bg-neutral-500 pl-4 pt-2 md:pt-4 pb-4",
            { "pb-10 mb-8": hasDataSources || showTaxonomyPicker }
          )}
        >
          <div className="flex justify-between items-center gap-2">
            <h2 className="text-h5 sb flex items-center gap-2 select-none">
              <SlidersHorizontal />
              Audience Definition
            </h2>

            <div className="text-p sb bg-white rounded-l-2xl flex flex-row items-center gap-4 pl-4 pr-3 py-0 h-10">
              <AudienceSize />
              {!isPublicTaxonomy && (
                <>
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
                </>
              )}
            </div>
          </div>

          {/*
          MARK: Datasource
          */}
          <div className="absolute left-4 right-3 top-16 mt-1 flex flex-row items-center gap-2 h-14">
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
            {showTaxonomyPicker && (
              <TaxonomyNodePicker onPick={handleTaxonomySelection} />
            )}
          </div>
        </div>

        {/*
        MARK: Scrollable
        */}
        <div className="flex-1 min-h-0">
          <div
            ref={scrollContainerRef}
            className="h-full overflow-y-auto custom-scrollbar px-4 pr-2 pb-12 scrollbar-none sm:custom-scrollbar space-y-2 pt-2"
          >
            <SignalsCard />
            {organizationData?.organization?.models ? (
              <LookaLikeModalCard
                value={conversation.audience.models as LookaLikeModel[]}
                onChange={handleLookalikeModelChange}
              />
            ) : null}

            {featureFlags.purchase_based_data && (
              <PurchaseBasedDataCard
                value={
                  conversation.audience.purchase_based_data as PurchaseBasedData
                }
                onChange={handlePurchaseBasedDataChange}
              />
            )}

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
