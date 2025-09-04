import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, SlidersHorizontal, Archive } from "lucide-react";
import { toast } from "sonner";

import Modal from "@/components/Modal";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { Taxonomy } from "@/models/Taxonomy";

interface TaxonomyBulkArchiveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taxonomy: Taxonomy | null;
  nodeId?: number;
  nodeType?: "folder" | "conversation";
  onArchived?: () => void;
}

export function TaxonomyBulkArchiveDialog({
  open,
  onOpenChange,
  taxonomy,
  nodeId,
  nodeType,
  onArchived,
}: TaxonomyBulkArchiveDialogProps) {
  const getAffectedAudiences = (): Partial<Conversation>[] => {
    if (!validateTaxonomyQuery.data?.activeConversations) {
      return [];
    }

    return validateTaxonomyQuery.data.activeConversations;
  };

  const validateTaxonomyQuery = useQuery({
    queryKey: ["validateTaxonomyForDeletion", taxonomy?._id, nodeId],
    queryFn: () => {
      if (nodeId !== undefined) {
        return API.validateTaxonomyNodeForDeletion(taxonomy!._id, nodeId);
      }
      return API.validateTaxonomyForDeletion(taxonomy!._id);
    },
    enabled: open && !!taxonomy?._id,
  });

  if (validateTaxonomyQuery.isError) {
    toast.error("Failed to validate taxonomy for bulk archive");
  }

  const bulkArchiveMutation = useMutation({
    mutationFn: ({
      taxonomyId,
      nodeId,
    }: {
      taxonomyId: string;
      nodeId: number;
    }) => {
      return API.bulkArchiveTaxonomyNodeDeliveries({
        taxonomyId,
        nodeId,
      });
    },
    onError: () => {
      toast.error("Failed to archive deliveries");
    },
    onSuccess: (result) => {
      const totalArchived = Array.isArray(result)
        ? result.reduce((sum, item) => {
            const count = item?.archived_delivery_keys?.length || 0;
            return sum + count;
          }, 0)
        : 0;
      toast.success(`Successfully archived ${totalArchived} deliveries`);
      onArchived?.();
      onOpenChange(false);
    },
  });

  const handleArchive = async () => {
    if (taxonomy && nodeId !== undefined) {
      try {
        await bulkArchiveMutation.mutateAsync({
          taxonomyId: taxonomy._id,
          nodeId,
        });
      } catch (error) {
        console.error("Failed to archive deliveries:", error);
      }
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={`Archive ${nodeType === "folder" ? "Taxonomy Folder" : "Taxonomy Audience"} Delivery`}
      description={`Archive all deliveries associated with this ${nodeType === "folder" ? "taxonomy folder" : "taxonomy audience"}`}
      footer={
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {!validateTaxonomyQuery.data?.isDeletable && (
            <Button
              className="self-end bg-orange-600 text-white hover:bg-orange-700"
              onClick={handleArchive}
              loading={bulkArchiveMutation.isPending}
            >
              Archive
            </Button>
          )}
        </div>
      }
    >
      {validateTaxonomyQuery.isLoading ? (
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900 mx-auto mb-4"></div>
          </div>
        </div>
      ) : validateTaxonomyQuery.data ? (
        <div className="space-y-4">
          {validateTaxonomyQuery.data.isDeletable ? (
            <div className="flex items-start gap-3 p-4 border border-blue-200 rounded-lg">
              <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center mt-0.5">
                <Check size={12} className="text-white" />
              </div>
              <div>
                <h3 className="font-semibold">No audiences to archive</h3>
                <p className="text-sm mt-1">
                  This{" "}
                  {nodeId !== undefined
                    ? nodeType === "folder"
                      ? "taxonomy folder and its descendants have"
                      : "taxonomy audience has"
                    : "taxonomy and its descendants have"}{" "}
                  no active deliveries that can be archived.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 border border-orange-200 rounded-lg">
                <div className="flex-shrink-0 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center mt-0.5">
                  <Archive className="w-3 h-3 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold">Archive Deliveries</h3>
                  <p className="text-sm mt-1">
                    This will archive all active deliveries for{" "}
                    {nodeId !== undefined
                      ? nodeType === "folder"
                        ? "audiences in this taxonomy folder"
                        : "this taxonomy audience"
                      : "this taxonomy and its descendants"}.
                  </p>
                </div>
              </div>
              {!validateTaxonomyQuery.data.isDeletable &&
                validateTaxonomyQuery.data.activeConversations &&
                validateTaxonomyQuery.data.activeConversations.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-900">
                      Audiences ({getAffectedAudiences().length})
                    </label>
                    <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-200 rounded-md p-3 bg-gray-50">
                      {getAffectedAudiences().map((conversation) => (
                        <div
                          key={conversation._id}
                          className="flex items-center gap-2 bg-white p-2 rounded border"
                        >
                          <SlidersHorizontal
                            size={16}
                            className="text-neutral-200 flex-shrink-0"
                          />
                          <span className="flex-1 px-2 py-1 text-sm">
                            {conversation.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
