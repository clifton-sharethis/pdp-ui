import React, { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";

import countryNames from "@/lib/ISO3166-1.alpha2.json";
import { API } from "@/lib/services/api";
import { flattenTreeToNodes } from "@/lib/taxonomyUtils";
import * as constants from "@/models/Audience/constants";
import { Destination } from "@/models/Destination";
import { TaxonomyNode, TreeNode } from "@/models/Taxonomy";

import AudienceListPanel from "./AudienceListPanel";
import DeliveryDestinationEditor from "./DeliveryDestinationEditor";
import Modal, { ModalProps } from "./Modal";
import Select from "./Select";
import Button from "./ui/ShadcnButton";

interface TaxonomyNodeDeliveryDialogProps extends Omit<ModalProps, "children"> {
  nodeId: string;
  taxonomyId: string;
  sourceTreeNodes?: TreeNode[];
  onSuccess?: () => void;
  hideAudiences?: boolean;
}

const TaxonomyNodeDeliveryDialog: React.FC<TaxonomyNodeDeliveryDialogProps> = ({
  nodeId,
  taxonomyId,
  sourceTreeNodes = [],
  onSuccess,
  onOpenChange,
  hideAudiences = false,
  ...props
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<Partial<Destination>[]>([]);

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

      const response = await API.deliverTaxonomyNode(deliveryPayload);
      
      if (response.errors && response.errors.length > 0) {
        const errorMessages = response.errors.map(err => err.error).join(', ');
        toast.error(`Delivery failed: ${errorMessages}`);
        return;
      }
      
      onSuccess?.();
      onOpenChange?.(false);
    } catch (error) {
      console.error("Failed to deliver taxonomy node:", error);
      toast.error("Failed to deliver taxonomy node. Please try again.");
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
      description={
        hideAudiences 
          ? "Create a new delivery configuration." 
          : `You are delivering ${numberOfAudiences} audience${numberOfAudiences !== 1 ? "s" : ""}.`
      }
      onOpenChange={onOpenChange}
      footer={
        <>
          <Button
            variant="ghost"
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
        {!hideAudiences && (
          <AudienceListPanel
            audiences={sourceAudiences}
            nodesTree={sourceTreeNodes}
            editable={false}
          />
        )}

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

        <DeliveryDestinationEditor
          destinations={destinations}
          onDestinationsChange={setDestinations}
        />
      </div>
    </Modal>
  );
};

export default TaxonomyNodeDeliveryDialog;
