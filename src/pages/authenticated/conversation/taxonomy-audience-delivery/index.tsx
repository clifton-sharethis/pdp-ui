import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";

import TaxonomyNodeDeliveryDialog from "@/components/TaxonomyNodeDeliveryDialog";
import Button from "@/components/ui/ShadcnButton";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { API } from "@/lib/services/api";
import { Delivery } from "@/models/Conversation";
import { UpdateTaxonomyConversationDeliveryParams } from "@/models/Taxonomy";
import {
  getTaxonomyConversationQueryKey,
  getConversationQueryKey,
} from "@/queries/conversation";
import { useTaxonomyById } from "@/queries/taxonomy";

import DeliveryCard from "./DeliveryCard";
import DeliveryEditPanel from "./DeliveryEditPanel";

export const TaxonomyAudienceDelivery = () => {
  const queryClient = useQueryClient();
  const params = useParams();
  const { data: conversation, isLoading } = useCurrentConversation();
  const [editingDelivery, setEditingDelivery] = useState<string | null>(null);
  const [showAddDeliveryDialog, setShowAddDeliveryDialog] = useState(false);

  const taxonomyId = conversation?.taxonomy?._id || "";
  const nodeId = conversation?.taxonomy?.nodeId?.toString() || "";
  const taxonomy = useTaxonomyById(taxonomyId);

  const { mutateAsync: archiveDelivery, isPending: isArchiving } = useMutation({
    mutationFn: (deliveryKey: string) =>
      API.archiveTaxonomyConversationDelivery({
        conversationId: conversation?._id || "",
        deliveryKey,
      }),
    onSuccess: () => {
      toast.success("Delivery archived successfully");
      invalidateQueries();
    },
    onError: (error) => {
      toast.error(`Failed to archive delivery: ${error.message}`);
    },
  });

  const { mutateAsync: updateDelivery, isPending: isUpdating } = useMutation({
    mutationFn: (params: UpdateTaxonomyConversationDeliveryParams) =>
      API.updateTaxonomyConversationDelivery(params),
    onSuccess: () => {
      toast.success("Delivery updated successfully");
      setEditingDelivery(null);
      invalidateQueries();
    },
    onError: (error) => {
      toast.error(`Failed to update delivery: ${error.message}`);
    },
  });

  const invalidateQueries = () => {
    const taxonomyId = params.id as string;
    const audienceId = params.audienceId as string;

    queryClient.invalidateQueries({
      queryKey: getTaxonomyConversationQueryKey(taxonomyId, audienceId),
    });

    if (conversation?._id) {
      queryClient.invalidateQueries({
        queryKey: getConversationQueryKey(conversation._id),
      });
    }
  };

  const deliveriesMap = conversation?.deliveries || {};
  const deliveriesEntries = Object.entries(deliveriesMap).sort(
    ([, a], [, b]) => {
      const dateA = new Date(a.updated_at || a.created_at);
      const dateB = new Date(b.updated_at || b.created_at);
      return dateB.getTime() - dateA.getTime();
    }
  );

  const handleEditDelivery = (deliveryKey: string) => {
    setEditingDelivery(editingDelivery === deliveryKey ? null : deliveryKey);
  };

  const handleSaveDelivery = async (
    deliveryKey: string,
    updatedDelivery: Partial<Delivery>
  ) => {
    try {
      await updateDelivery({
        conversationId: conversation?._id || "",
        deliveryKey,
        destinations: updatedDelivery.destinations,
        countries: updatedDelivery.countries,
        api_integration_fields: updatedDelivery.api_integration_fields,
      });
    } catch (error) {
      console.error("Error updating delivery:", error);
    }
  };

  const handleArchiveDelivery = async (deliveryKey: string) => {
    try {
      await archiveDelivery(deliveryKey);
    } catch (error) {
      console.error("Error archiving delivery:", error);
    }
  };

  const handleCancelEdit = () => {
    setEditingDelivery(null);
  };

  const handleAddDeliverySuccess = () => {
    invalidateQueries();
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-4">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  if (!conversation?.taxonomy) {
    return null;
  }

  return (
    <>
      <div className="h-full overflow-y-auto">
        <div className="max-w-7xl mx-auto p-4">
          {deliveriesEntries.length === 0 ? (
            <div className="border border-gray-200 rounded-lg p-6 text-center text-gray-500">
              No deliveries found
            </div>
          ) : (
            <div className="space-y-4">
              {deliveriesEntries.map(([deliveryKey, delivery]) => (
                <DeliveryCard
                  key={deliveryKey}
                  delivery={delivery}
                  onEdit={() => handleEditDelivery(deliveryKey)}
                  onArchive={() => handleArchiveDelivery(deliveryKey)}
                  isArchiving={isArchiving}
                >
                  {editingDelivery === deliveryKey && (
                    <DeliveryEditPanel
                      delivery={delivery}
                      onSave={(updatedDelivery) =>
                        handleSaveDelivery(deliveryKey, updatedDelivery)
                      }
                      onCancel={handleCancelEdit}
                      isLoading={isUpdating}
                      hideBulkReplaceCountries
                    />
                  )}
                </DeliveryCard>
              ))}
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <Button
              onClick={() => setShowAddDeliveryDialog(true)}
              variant="default"
              disabled={!taxonomyId || !nodeId || !taxonomy}
            >
              Add Delivery
            </Button>
          </div>
        </div>
      </div>

      <TaxonomyNodeDeliveryDialog
        open={showAddDeliveryDialog}
        onOpenChange={setShowAddDeliveryDialog}
        nodeId={nodeId}
        taxonomyId={taxonomyId}
        hideAudiences
        onSuccess={handleAddDeliverySuccess}
      />
    </>
  );
};
