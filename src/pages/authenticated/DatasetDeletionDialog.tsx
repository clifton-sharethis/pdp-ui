import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Globe, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router";

import Modal from "@/components/Modal";
import StyledDateFromNow from "@/components/StyledDateFromNow";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import { DatasetDeletionRequest } from "@/models/DatasetDeletionRequest";
import {
  getDatasetsQueryKey,
  getDatasetsSearchQueryKey,
} from "@/queries/dataset";

interface DatasetDeletionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  datasetId: string;
  datasetName?: string;
}

export default function DatasetDeletionDialog({
  open,
  onOpenChange,
  datasetId,
  datasetName,
}: DatasetDeletionDialogProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const deletionRequestQuery = useQuery({
    queryKey: ["dataset-deletion-request", datasetId],
    queryFn: () => API.datasetDeletionRequest(datasetId),
    enabled: open && !!datasetId,
  });

  const archiveAndDeleteMutation = useMutation({
    mutationFn: async () => {
      // 1) Archive associated audiences/deliveries
      try {
        const res = await API.deleteDatasetConversations(datasetId);
        toast.success(
          res?.message || "Archived associated audiences and deliveries."
        );
      } catch (_e) {
        toast.error("Failed to archive associated audiences and deliveries.");
        throw _e;
      }

      // 2) Delete dataset
      const deletingToastId = `delete-${datasetId}`;
      try {
        toast.loading("Deleting dataset…", { id: deletingToastId });
        await API.deleteDataset(datasetId);
        toast.success("Dataset deleted successfully", { id: deletingToastId });
      } catch (_e) {
        toast.error("Failed to delete dataset, please try again.", {
          id: deletingToastId,
        });
        throw _e;
      }
    },
    onSuccess: async () => {
      // Invalidate datasets lists and navigate away
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getDatasetsQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getDatasetsSearchQueryKey() }),
      ]);
      onOpenChange(false);
      navigate("/datasets");
    },
  });

  const renderResources = (data?: DatasetDeletionRequest | undefined) => {
    const items = data?.resources ?? [];
    if (items.length === 0) {
      return (
        <div className="text-sm text-neutral-500">No associated audiences found.</div>
      );
    }
    return (
      <div className="border border-neutral-400 rounded-md overflow-hidden mt-4">
        <div className="grid grid-cols-[1fr_260px] text-sm font-medium text-royal px-4 py-2">
          <div>Audience</div>
          <div className="pl-2">Created by</div>
        </div>
        <div className="max-h-72 overflow-y-auto">
          {items.map((item: any) => (
            <div
              key={item._id}
              className="grid grid-cols-[1fr_260px] items-start px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
              onClick={() => navigate(`/conversations/${item._id}/assistant`)}
            >
              <div className="pr-4">
                <div className="font-medium">{item.name}</div>
                <div className="mt-2 flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    {item.updatedAt ? (
                      <StyledDateFromNow value={new Date(item.updatedAt)} />
                    ) : (
                      <span>—</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Globe size={14} />
                    <span>
                      {(item.audience?.countries || []).join(", ") || "—"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="pl-2 text-sm text-neutral-700 break-words">
                {item?.createdBy?.email || "—"}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={datasetName ? `Delete Dataset – ${datasetName}` : "Delete Dataset"}
      footer={
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Back
          </Button>
          <Button
            className="self-end bg-error gap-2 text-white hover:bg-error-50"
            onClick={() => archiveAndDeleteMutation.mutate()}
            loading={archiveAndDeleteMutation.isPending}
          >
            Archive and Delete
          </Button>
        </div>
      }
    >
      <div className="text-sm text-neutral-700">
        This dataset is currently used by active audience and audience deliveries.
        To delete this dataset, all associated active audience and audience deliveries must be archived.
      </div>
      <div className="mt-3 text-sm text-neutral-700">
        Do you want to archive all associated audiences and active deliveries to proceed with deletion?
      </div>
      {deletionRequestQuery.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-neutral-600">
          <AlertCircle size={16} />
          Checking dataset usage…
        </div>
      ) : deletionRequestQuery.isError ? (
        <div className="text-sm text-error">Failed to load dataset usage.</div>
      ) : (
        renderResources(deletionRequestQuery.data)
      )}
    </Modal>
  );
}

