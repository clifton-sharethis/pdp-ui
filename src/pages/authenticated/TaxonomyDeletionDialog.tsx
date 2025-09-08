import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertCircle, Check, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";

import Modal from "@/components/Modal";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { Taxonomy } from "@/models/Taxonomy";

interface TaxonomyDeletionWarningDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taxonomy: Taxonomy | null;
  nodeId?: number;
  nodeType?: "folder" | "conversation";
  onDeleted?: () => void;
}

export function TaxonomyDeletionDialog({
  open,
  onOpenChange,
  taxonomy,
  nodeId,
  nodeType,
  onDeleted,
}: TaxonomyDeletionWarningDialogProps) {
  const getBlockingAudiences = (): Partial<Conversation>[] => {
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
    toast.error("Failed to validate taxonomy for deletion");
  }

  const deleteTaxonomyMutation = useMutation({
    mutationFn: ({
      taxonomyId,
      nodeId,
    }: {
      taxonomyId: string;
      nodeId?: number;
    }) => {
      if (nodeId !== undefined) {
        return API.deleteTaxonomyNode(taxonomyId, nodeId);
      }
      return API.deleteTaxonomy(taxonomyId);
    },
    onError: () => {
      toast.error(
        nodeId !== undefined
          ? `Failed to delete ${nodeType === "folder" ? "taxonomy folder" : "taxonomy audience"}`
          : "Failed to delete taxonomy"
      );
    },
    onSuccess: () => {
      toast.success(
        nodeId !== undefined
          ? `${nodeType === "folder" ? "Taxonomy Folder" : "Taxonomy Audience"} deleted successfully`
          : "Taxonomy deleted successfully"
      );
      onDeleted?.();
      onOpenChange(false);
    },
  });

  const handleDelete = async () => {
    if (taxonomy) {
      try {
        await deleteTaxonomyMutation.mutateAsync({
          taxonomyId: taxonomy._id,
          nodeId,
        });
      } catch (error) {
        console.error("Failed to delete:", error);
      }
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={
        nodeId !== undefined
          ? `Delete ${nodeType === "folder" ? "Taxonomy Folder" : "Taxonomy Audience"}`
          : "Delete Taxonomy"
      }
      description={`Checking if ${
        nodeId !== undefined
          ? nodeType === "folder"
            ? "taxonomy folder"
            : "taxonomy audience"
          : "taxonomy"
      } can be safely deleted`}
      footer={
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {validateTaxonomyQuery.data?.isDeletable && (
            <Button
              className="self-end bg-error gap-2 text-white hover:bg-error-50"
              onClick={handleDelete}
              loading={deleteTaxonomyMutation.isPending}
            >
              Delete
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
            <div className="flex items-start gap-3 p-4 border border-green-500 rounded-lg">
              <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center mt-0.5">
                <Check size={12} />
              </div>
              <div>
                <h3 className="font-semibold">No associated deliveries</h3>
                <p className="text-sm mt-1">
                  This{" "}
                  {nodeId !== undefined
                    ? nodeType === "folder"
                      ? "taxonomy folder"
                      : "taxonomy audience"
                    : "taxonomy"}{" "}
                  has no active deliveries and can be safely deleted.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 0 border border-red-200 rounded-lg">
                <div className="flex-shrink-0 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center mt-0.5">
                  <AlertCircle className="w-3 h-3 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold">Cannot Delete</h3>
                  <p className="text-sm mt-1">
                    This{" "}
                    {nodeId !== undefined
                      ? nodeType === "folder"
                        ? "taxonomy folder"
                        : "taxonomy audience"
                      : "taxonomy"}{" "}
                    has active deliveries and cannot be deleted until they are archived.
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-900">
                  Blocking Audiences ({getBlockingAudiences().length})
                </label>
                <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-200 rounded-md p-3 bg-gray-50">
                  {getBlockingAudiences().map((conversation) => (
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
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
