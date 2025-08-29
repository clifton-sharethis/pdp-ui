import { Plus, Trash } from "lucide-react";
import React, { useState, useEffect, useMemo } from "react";

import useOrganizationDestinations from "@/hooks/useOrganizationDestinations";
import countryNames from "@/lib/ISO3166-1.alpha2.json";
import { API } from "@/lib/services/api";
import { flattenTreeToNodes } from "@/lib/taxonomyUtils";
import * as constants from "@/models/Audience/constants";
import { Destination } from "@/models/Destination";
import { TaxonomyNode, TreeNode } from "@/models/Taxonomy";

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
  const [destinations, setDestinations] = useState<Partial<Destination>[]>([]);

  const availableDestinationsQuery = useOrganizationDestinations();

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
    const newDestination: Partial<Destination> = {};
    setDestinations([...destinations, newDestination]);
  };

  const deleteDestination = (index: number) => {
    const updatedDestinations = destinations.filter((_, i) => i !== index);
    setDestinations(updatedDestinations);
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
        destinations: destinations.filter((d) => d.slug) || [],
        ...(selectedCountries.length > 0 && { countries: selectedCountries }),
        fields: {},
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

  const canDeliver =
    destinations.length > 0 && destinations.some((d) => d.slug) && !isLoading;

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
        <AudienceListPanel
          audiences={sourceAudiences}
          nodesTree={sourceTreeNodes}
          editable={false}
        />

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
              {destinations.map((destination, index) => (
                <Card
                  key={index}
                  variant="inner"
                  label={destination.name || "New Destination"}
                  actions={[
                    {
                      id: "delete",
                      icon: <Trash size={16} />,
                      label: "Delete",
                      onClick: () => deleteDestination(index),
                    },
                  ]}
                >
                  <Select
                    className="border border-neutral-300 !rounded-md text-sm"
                    placeholder="Select Destination"
                    value={
                      destination.slug
                        ? {
                            value: destination.slug,
                            label: destination.name,
                          }
                        : null
                    }
                    options={availableDestinationsQuery
                      .filter(
                        (dest) =>
                          !destinations.some(
                            (d, i) => i !== index && d.slug === dest.slug
                          )
                      )
                      .map((dest) => ({
                        value: dest.slug,
                        label: dest.name,
                      }))}
                    onChange={(
                      selected: { value: string; label: string } | null
                    ) => {
                      if (selected) {
                        const updatedDestinations = [...destinations];
                        updatedDestinations[index] = {
                          ...availableDestinationsQuery.find(
                            (d) => d.slug === selected.value
                          ),
                        };
                        setDestinations(updatedDestinations);
                      }
                    }}
                  />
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
