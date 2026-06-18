import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Copy, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Input } from "@/components/Input";
import Modal from "@/components/Modal";
import Button from "@/components/ui/ShadcnButton";
import UploadBox from "@/components/UploadBox";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { API } from "@/lib/services/api";
import type { LookalikeModelV2 } from "@/models/LookalikeModelV2";

interface CreateModelModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When provided the modal opens directly to the detail/upload view. */
  initialModel?: LookalikeModelV2 | null;
}

export function CreateModelModal({
  open,
  onOpenChange,
  initialModel = null,
}: CreateModelModalProps) {
  const queryClient = useQueryClient();
  const featureFlags = useOrganizationFeatureFlags();
  const [name, setName] = useState("");
  const [suppressSeed, setSuppressSeed] = useState(true);
  const [createdModel, setCreatedModel] = useState<LookalikeModelV2 | null>(null);

  const activeModel = createdModel ?? initialModel;

  const reset = () => {
    setName("");
    setSuppressSeed(true);
    setCreatedModel(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) reset();
  };

  const createMutation = useMutation({
    mutationFn: () =>
      API.createLookalikeModelV2({
        name: name.trim(),
        suppressSeed,
        turbo: featureFlags.dataset_turbo_mode || false,
      }),
    onSuccess: async (model) => {
      await queryClient.invalidateQueries({ queryKey: ["lookalike-models-v2"] });
      setCreatedModel(model);
      toast.success("Lookalike model created.");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to create model."),
  });

  const uploadMutation = useMutation({
    mutationFn: ({ datasetId, file }: { datasetId: string; file: File }) =>
      API.uploadDatasetFile(datasetId, file),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["lookalike-models-v2"] });
      toast.success("Seed data uploaded successfully.");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to upload file."),
  });

  const { data: s3Size, isLoading: isS3SizeLoading } = useQuery({
    queryKey: ["dataset-s3-size", activeModel?.datasetId],
    queryFn: () => API.getDatasetS3Size({ dataset_id: activeModel!.datasetId! }),
    enabled: open && !!activeModel?.datasetId,
  });

  const { data: dataset } = useQuery({
    queryKey: ["dataset", activeModel?.datasetId],
    queryFn: () => API.loadDataset(activeModel!.datasetId!),
    enabled: open && !!activeModel?.datasetId,
  });

  const s3Path = dataset?.s3StorageLocation
    ? dataset.s3StorageLocation.replace("YYYYMMDD", dayjs().format("YYYYMMDD"))
    : undefined;

  const hasUploadedData = (s3Size?.bytes || 0) > 0;

  const copyToClipboard = async (text?: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard.");
    } catch {
      toast.error("Failed to copy.");
    }
  };

  return (
    <Modal
      title={activeModel ? activeModel.name : "New Lookalike Model"}
      description={
        activeModel
          ? "View details or upload seed data."
          : "Create a single-seed lookalike model."
      }
      open={open}
      onOpenChange={handleOpenChange}
      wrapperClassName="max-w-2xl"
      autoFocus
    >
      {!activeModel ? (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) {
              toast.error("Name is required.");
              return;
            }
            createMutation.mutate();
          }}
        >
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Name</label>
            <Input
              name="name"
              placeholder="Enter model name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
            <input
              type="checkbox"
              checked={suppressSeed}
              onChange={(e) => setSuppressSeed(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300"
            />
            Suppress seed IDs from output
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending && (
                <Loader2 size={14} className="animate-spin mr-1.5" />
              )}
              Create Model
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="rounded-lg border border-neutral-400 p-4 space-y-2 text-sm">
            <div>
              <span className="font-semibold">Name:</span> {activeModel.name}
            </div>
            <div>
              <span className="font-semibold">Status:</span>{" "}
              {activeModel.status}
            </div>
            {activeModel.category && (
              <div>
                <span className="font-semibold">Category:</span>{" "}
                {activeModel.category}
              </div>
            )}
          </div>

          {activeModel.datasetId && (
            <>
              {isS3SizeLoading ? (
                <div className="flex items-center gap-2 text-sm text-neutral-300 py-2">
                  <Loader2 size={14} className="animate-spin" />
                  Checking uploaded data…
                </div>
              ) : hasUploadedData ? (
                <div className="rounded-lg border border-neutral-400 p-4 space-y-2">
                  <p className="text-sm font-semibold">Data is already connected</p>
                  <p className="text-sm text-neutral-200">
                    We found source data for this model in S3. You can keep using the
                    current data, or upload more files to the same path below if you
                    want to add to it.
                  </p>
                  <p className="text-sm pt-1">
                    <span className="font-semibold">Current uploaded size:</span>{" "}
                    {s3Size?.mb?.toFixed(2)} MB{" "}
                    <span className="text-neutral-300">
                      ({s3Size?.bytes?.toLocaleString() || 0} bytes)
                    </span>
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-1">
                  <p className="text-sm font-semibold text-amber-800">No data uploaded yet</p>
                  <p className="text-sm text-amber-700">
                    Upload a seed data file below to start training this model.
                  </p>
                </div>
              )}

              <div className="rounded-lg border border-neutral-400 p-4 space-y-2">
                <p className="text-sm font-medium">Dataset ID</p>
                <div className="flex items-center gap-2">
                  <Input
                    name="dataset_id"
                    value={activeModel.datasetId}
                    disabled
                    className="flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => copyToClipboard(activeModel.datasetId)}
                    className="shrink-0"
                  >
                    <Copy size={18} />
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-neutral-400 p-4 space-y-3">
                <p className="text-sm font-medium">
                  {hasUploadedData ? "Upload Additional Data" : "Upload Seed Data"}
                </p>
                {s3Path && (
                  <div className="flex flex-col gap-1.5">
                    <p className="text-sm font-medium text-gray-700">
                      Upload your seed data directly to the S3 path, or use the file selector below.
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide shrink-0">Upload Path</span>
                      <span className="font-mono text-xs text-gray-700 truncate" title={s3Path}>{s3Path}</span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(s3Path)}
                        className="shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        <Copy size={12} />
                      </button>
                    </div>
                    <span className="text-xs text-gray-400">
                      To upload manually, add your seed data files to this S3 path. For example, if your file is named <code className="font-mono">my_ids.csv</code>, the full path would be <code className="font-mono">{s3Path}/my_ids.csv</code>.
                    </span>
                  </div>
                )}
                <UploadBox
                  loading={uploadMutation.isPending}
                  onSelect={(file) =>
                    uploadMutation.mutate({
                      datasetId: activeModel.datasetId!,
                      file,
                    })
                  }
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={uploadMutation.isPending}
            >
              Close
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
