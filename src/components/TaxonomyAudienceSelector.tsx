import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useMemo, useRef, useState } from "react";

import Select from "@/components/Select";
import { API } from "@/lib/services/api";
import { buildHierarchyPath } from "@/lib/taxonomyUtils";
import { TaxonomyAudiencesSuggestion } from "@/models/HistoryItem/Common";
import { Taxonomy } from "@/models/Taxonomy";
import { useTaxonomiesQuery } from "@/queries/taxonomy";

export interface TaxonomyAudienceSelectorProps {
  taxonomyId?: string;
  nodeId?: number;
  onAudienceSelect: (suggestion: TaxonomyAudiencesSuggestion) => void;
}

/**
 * Selector for choosing taxonomy and audience from dropdowns
 */
const TaxonomyAudienceSelector: React.FC<TaxonomyAudienceSelectorProps> = ({
  taxonomyId,
  nodeId,
  onAudienceSelect,
}) => {
  // MARK: resources
  const hasPreselected = useRef(false);

  // MARK: queries
  const { query: taxonomiesQuery } = useTaxonomiesQuery(); // org taxonomies

  const publicTaxonomiesQuery = useQuery({
    queryKey: ["public-taxonomies"],
    queryFn: () => API.getPublicTaxonomies(),
  });

  // MARK: state
  const [selectedTaxonomyId, setSelectedTaxonomyId] = useState<
    string | undefined
  >(taxonomyId);

  // MARK: memos
  const taxonomies = useMemo(() => {
    const organizationTaxonomies = taxonomiesQuery?.data?.items || [];
    const publicTaxonomies = publicTaxonomiesQuery?.data || [];
    return [...publicTaxonomies, ...organizationTaxonomies];
  }, [taxonomiesQuery?.data?.items, publicTaxonomiesQuery?.data]);

  const taxonomyOptions = useMemo(() => {
    return taxonomies.map((taxonomy: Taxonomy) => ({
      label: taxonomy.name,
      value: taxonomy._id,
    }));
  }, [taxonomies]);

  const selectedTaxonomyOption = useMemo(() => {
    return taxonomyOptions.find((opt) => opt.value === selectedTaxonomyId);
  }, [taxonomyOptions, selectedTaxonomyId]);

  const selectedTaxonomy = useMemo(() => {
    return taxonomies.find((t: Taxonomy) => t._id === selectedTaxonomyId);
  }, [taxonomies, selectedTaxonomyId]);

  const audienceNodes = useMemo(() => {
    if (!selectedTaxonomy?.nodes) return [];

    const taxonomyNodes = selectedTaxonomy.nodes;
    return Object.values(taxonomyNodes)
      .filter((node) => node.conversationId)
      .map((node) => ({
        id: node.id,
        name: buildHierarchyPath(node, taxonomyNodes),
        conversationId: node.conversationId,
      }));
  }, [selectedTaxonomy]);

  const audienceOptions = useMemo(() => {
    return audienceNodes.map((node) => ({
      label: node.name,
      value: node.conversationId || "",
    }));
  }, [audienceNodes]);

  // MARK: effects
  useEffect(
    function preselectAudienceNode() {
      // Only pre-select once when both taxonomyId and nodeId are provided
      if (
        !hasPreselected.current &&
        taxonomyId &&
        nodeId !== undefined &&
        audienceNodes.length > 0
      ) {
        const targetNode = audienceNodes.find((node) => node.id === nodeId);

        if (targetNode && targetNode.conversationId) {
          const suggestion: TaxonomyAudiencesSuggestion = {
            _id: targetNode.conversationId,
            name: targetNode.name,
            taxonomy: {
              _id: taxonomyId,
              nodeId: targetNode.id,
            },
          };

          hasPreselected.current = true;
          onAudienceSelect(suggestion);
        }
      }
    },
    [taxonomyId, nodeId, audienceNodes, onAudienceSelect]
  );

  // MARK: handlers
  const handleTaxonomyChange = (
    option: { label: string; value: string } | null
  ) => {
    const taxonomyId = option?.value;
    setSelectedTaxonomyId(taxonomyId);
  };

  const handleAudienceSelect = (
    option: { label: string; value: string } | null
  ) => {
    if (!option) return;

    const selectedNode = audienceNodes.find(
      (node) => node.conversationId === option.value
    );
    if (!selectedNode) return;

    const newSuggestion: TaxonomyAudiencesSuggestion = {
      _id: option.value,
      name: option.label,
      taxonomy: {
        _id: selectedTaxonomyId!,
        nodeId: selectedNode.id,
      },
    };

    setSelectedTaxonomyId(undefined);
    onAudienceSelect(newSuggestion);
  };

  // MARK: render

  return (
    <div className="mt-4 pt-4 border-t flex gap-2 px-2">
      {/* Taxonomy Selection */}
      <div className="flex-1">
        <Select
          value={selectedTaxonomyOption}
          onChange={handleTaxonomyChange}
          options={taxonomyOptions}
          placeholder="Choose a taxonomy..."
          className="w-full"
        />
      </div>

      {/* Audience Selection */}
      {selectedTaxonomyId && (
        <div className="flex-1">
          <Select
            value={undefined}
            onChange={handleAudienceSelect}
            options={audienceOptions}
            placeholder="Choose an audience..."
            className="w-full"
            searchable
          />
        </div>
      )}
    </div>
  );
};

export default TaxonomyAudienceSelector;
