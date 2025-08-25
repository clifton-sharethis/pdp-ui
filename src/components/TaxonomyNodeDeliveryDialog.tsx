import { Plus, Trash } from "lucide-react";
import React, { useState, useEffect, useMemo } from "react";

import countryNames from "@/lib/ISO3166-1.alpha2.json";
import { API } from "@/lib/services/api";
import { flattenTreeToNodes } from "@/lib/taxonomyUtils";
import * as constants from "@/models/Audience/constants";
import { TaxonomyNode, TreeNode } from "@/models/Taxonomy";

import ActionBadge from "./ActionBadge";
import AudienceListPanel from "./AudienceListPanel";
import Card from "./Card";
import Modal, { ModalProps } from "./Modal";
import Select from "./Select";
import Button from "./ui/ShadcnButton";

interface TaxonomyNodeDeliveryDialogProps extends Omit<ModalProps, "children"> {
  nodeId: string;
  taxonomyId: string;
  sourceTreeNodes: TreeNode[];
  onSuccess?: () => void;
}

interface Destination {
  id: string;
  name: string;
  mappingIds: string[];
  fields: Record<string, string>;
}

const TaxonomyNodeDeliveryDialog: React.FC<TaxonomyNodeDeliveryDialogProps> = ({
  nodeId,
  taxonomyId,
  sourceTreeNodes,
  onSuccess,
  onOpenChange,
  ...props
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);

  // Get the audiences from the selected node
  const sourceAudiences = useMemo(() => {
    if (!sourceTreeNodes.length) return [];

    const { orderedNodes } = flattenTreeToNodes(sourceTreeNodes);

    const sourceNode = orderedNodes.find(
      (node) => node.id.toString() === nodeId
    );

    if (!sourceNode) return [];

    if (sourceNode.type === "conversation") {
      return [sourceNode];
    } else if (sourceNode.type === "folder") {
      const getAllConversationChildren = (parentId: number): TaxonomyNode[] => {
        const children = orderedNodes.filter(
          (node) => node.parentId === parentId
        );

        const conversations: TaxonomyNode[] = [];

        for (const child of children) {
          if (child.type === "conversation") {
            conversations.push(child);
          } else if (child.type === "folder") {
            conversations.push(...getAllConversationChildren(child.id));
          }
        }

        return conversations;
      };

      return getAllConversationChildren(sourceNode.id);
    }

    return [];
  }, [sourceTreeNodes, nodeId]);

  const numberOfAudiences = sourceAudiences.length;

  useEffect(() => {
    if (props.open) {
      setSelectedCountries([]);
      setDestinations([]);
    }
  }, [props.open]);

  const countryOptions = constants.countries.map((country) => ({
    value: country,
    label:
      country === "Global"
        ? country
        : (countryNames as Record<string, string>)[country] || country,
  }));

  const addDestination = () => {
    const newDestination: Destination = {
      id: `destination-${Date.now()}`,
      name: "The Trade Desk",
      mappingIds: ["iOS ID", "Android ID", "UID V2"],
      fields: {
        ttdPartnerId: "",
        ttdRateType: "",
        ttdCpmRate: "",
        ttdPercentOfMediaCostRate: "",
      },
    };
    setDestinations([...destinations, newDestination]);
  };

  const removeDestination = (destinationId: string) => {
    setDestinations(destinations.filter((d) => d.id !== destinationId));
  };

  const removeMappingId = (destinationId: string, mappingId: string) => {
    setDestinations(
      destinations.map((dest) =>
        dest.id === destinationId
          ? {
              ...dest,
              mappingIds: dest.mappingIds.filter((id) => id !== mappingId),
            }
          : dest
      )
    );
  };

  const addMappingId = (destinationId: string) => {
    const newMappingId = `New Mapping ID ${Date.now()}`;
    setDestinations(
      destinations.map((dest) =>
        dest.id === destinationId
          ? {
              ...dest,
              mappingIds: [...dest.mappingIds, newMappingId],
            }
          : dest
      )
    );
  };

  const updateDestinationField = (
    destinationId: string,
    field: string,
    value: string
  ) => {
    setDestinations(
      destinations.map((dest) =>
        dest.id === destinationId
          ? {
              ...dest,
              fields: { ...dest.fields, [field]: value },
            }
          : dest
      )
    );
  };

  const handleDeliver = async () => {
    if (destinations.length === 0) {
      return;
    }

    try {
      setIsLoading(true);

      const deliveryPayload = {
        taxonomyId,
        nodeId,
        destinations: destinations.map((d) =>
          d.name.toLowerCase().replace(/\s+/g, "_")
        ),
        ...(selectedCountries.length > 0 && { countries: selectedCountries }),
        fields: destinations.reduce(
          (acc, dest) => {
            Object.entries(dest.fields).forEach(([key, value]) => {
              if (value.trim()) {
                acc[`${dest.id}_${key}`] = value;
              }
            });
            return acc;
          },
          {} as Record<string, string>
        ),
      };

      await API.deliverTaxonomyNode(deliveryPayload);
      onSuccess?.();
      onOpenChange?.(false);
    } catch (error) {
      console.error("Failed to deliver taxonomy node:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    onOpenChange?.(false);
  };

  const canDeliver = destinations.length > 0 && !isLoading;

  return (
    <Modal
      wrapperClassName="max-w-4xl"
      contentClassName="flex flex-col gap-4"
      title="Audience Delivery"
      description={`You are delivering ${numberOfAudiences} audience${numberOfAudiences !== 1 ? "s" : ""}.`}
      onOpenChange={onOpenChange}
      footer={
        <>
          <Button
            variant="outline"
            className="border-none"
            onClick={handleCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeliver}
            disabled={!canDeliver}
            loading={isLoading}
          >
            Deliver
          </Button>
        </>
      }
      {...props}
    >
      <div className="space-y-6">
        {/* Audiences Section */}
        <AudienceListPanel
          audiences={sourceAudiences}
          nodesTree={sourceTreeNodes}
          editable={false}
        />

        {/* Countries Section */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900">
            Bulk Replace Countries
          </label>
          <Select
            className="border border-neutral-300 !rounded-md text-sm"
            isMulti={true}
            placeholder="Select countries..."
            value={selectedCountries.map((country) => ({
              value: country,
              label:
                country === "Global"
                  ? country
                  : (countryNames as Record<string, string>)[country] ||
                    country,
            }))}
            options={countryOptions}
            onChange={(selected: { value: string; label: string }[] | null) => {
              setSelectedCountries(
                selected ? selected.map((s) => s.value) : []
              );
            }}
          />
        </div>

        {/* Destinations Section */}
        <Card
          variant="outer"
          label="Destinations"
          actions={[
            {
              id: "add",
              icon: <Plus size={16} />,
              label: "Add Destinations",
              onClick: addDestination,
            },
          ]}
        >
          {destinations.length === 0 ? (
            <div className="text-sm text-gray-500 italic py-4">
              No destinations added yet
            </div>
          ) : (
            <div className="space-y-4">
              {destinations.map((destination) => (
                <Card
                  key={destination.id}
                  variant="inner"
                  label={destination.name}
                  actions={[
                    {
                      id: "add-mapping",
                      icon: <Plus size={16} />,
                      label: "Add Mapping ID",
                      onClick: () => addMappingId(destination.id),
                    },
                    {
                      id: "remove",
                      icon: <Trash size={16} />,
                      label: "Remove",
                      onClick: () => removeDestination(destination.id),
                    },
                  ]}
                >
                  <div className="space-y-4">
                    {/* Mapping IDs */}
                    <div className="flex flex-wrap gap-2">
                      {destination.mappingIds.map((mappingId) => (
                        <ActionBadge
                          key={mappingId}
                          variant="applied"
                          onClick={() =>
                            removeMappingId(destination.id, mappingId)
                          }
                        >
                          {mappingId}
                        </ActionBadge>
                      ))}
                    </div>

                    {/* TTD Fields */}
                    <div className="bg-white border border-gray-200 rounded-md p-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">
                            TTD Partner ID
                          </label>
                          <Select
                            className="border border-neutral-300 !rounded-md text-sm"
                            placeholder="Select Partner ID..."
                            value={
                              destination.fields.ttdPartnerId
                                ? {
                                    value: destination.fields.ttdPartnerId,
                                    label: destination.fields.ttdPartnerId,
                                  }
                                : null
                            }
                            options={[]} // TODO: Add actual options
                            onChange={(
                              selected: { value: string; label: string } | null
                            ) =>
                              updateDestinationField(
                                destination.id,
                                "ttdPartnerId",
                                selected?.value || ""
                              )
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">
                            TTD Rate Type
                          </label>
                          <Select
                            className="border border-neutral-300 !rounded-md text-sm"
                            placeholder="Select Rate Type..."
                            value={
                              destination.fields.ttdRateType
                                ? {
                                    value: destination.fields.ttdRateType,
                                    label: destination.fields.ttdRateType,
                                  }
                                : null
                            }
                            options={[]} // TODO: Add actual options
                            onChange={(
                              selected: { value: string; label: string } | null
                            ) =>
                              updateDestinationField(
                                destination.id,
                                "ttdRateType",
                                selected?.value || ""
                              )
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">
                            TTD CPM Rate
                          </label>
                          <Select
                            className="border border-neutral-300 !rounded-md text-sm"
                            placeholder="Select CPM Rate..."
                            value={
                              destination.fields.ttdCpmRate
                                ? {
                                    value: destination.fields.ttdCpmRate,
                                    label: destination.fields.ttdCpmRate,
                                  }
                                : null
                            }
                            options={[]} // TODO: Add actual options
                            onChange={(
                              selected: { value: string; label: string } | null
                            ) =>
                              updateDestinationField(
                                destination.id,
                                "ttdCpmRate",
                                selected?.value || ""
                              )
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">
                            TTD Percent of Media Cost Rate
                          </label>
                          <Select
                            className="border border-neutral-300 !rounded-md text-sm"
                            placeholder="Select Percent Rate..."
                            value={
                              destination.fields.ttdPercentOfMediaCostRate
                                ? {
                                    value:
                                      destination.fields
                                        .ttdPercentOfMediaCostRate,
                                    label:
                                      destination.fields
                                        .ttdPercentOfMediaCostRate,
                                  }
                                : null
                            }
                            options={[]} // TODO: Add actual options
                            onChange={(
                              selected: { value: string; label: string } | null
                            ) =>
                              updateDestinationField(
                                destination.id,
                                "ttdPercentOfMediaCostRate",
                                selected?.value || ""
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Card>
      </div>
    </Modal>
  );
};

export default TaxonomyNodeDeliveryDialog;
