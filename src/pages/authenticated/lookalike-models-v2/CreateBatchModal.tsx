import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { CheckCircle, Copy, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Input } from "@/components/Input";
import Modal from "@/components/Modal";
import Button from "@/components/ui/ShadcnButton";
import UploadBox from "@/components/UploadBox";
import { API } from "@/lib/services/api";
import type { LookalikeModelBatch } from "@/models/LookalikeModelV2";

type Step = "form" | "upload";

interface CreateBatchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When provided the modal opens directly to the upload/detail view. */
  initialBatch?: LookalikeModelBatch | null;
}

export function CreateBatchModal({
  open,
  onOpenChange,
  initialBatch = null,
}: CreateBatchModalProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [suppressSeed, setSuppressSeed] = useState(true);
  const [step, setStep] = useState<Step>("form");
  const [createdBatch, setCreatedBatch] = useState<LookalikeModelBatch | null>(null);

  const staleBatch = createdBatch ?? initialBatch;

  const { data: liveBatch } = useQuery({
    queryKey: ["lookalike-model-batch", staleBatch?._id],
    queryFn: () => API.getLookalikeModelBatch(staleBatch!._id),
    enabled: open && !!staleBatch?._id,
  });

  const activeBatch = liveBatch ?? staleBatch;
  const activeStep: Step = activeBatch ? "upload" : step;

  const { data: dataset } = useQuery({
    queryKey: ["dataset", activeBatch?.datasetId],
    queryFn: () => API.loadDataset(activeBatch!.datasetId!),
    enabled: open && !!activeBatch?.datasetId,
  });

  const s3Path = dataset?.s3StorageLocation
    ? dataset.s3StorageLocation.replace("YYYYMMDD", dayjs().format("YYYYMMDD"))
    : undefined;

  const reset = () => {
    setName("");
    setSuppressSeed(true);
    setStep("form");
    setCreatedBatch(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) reset();
  };

  const createMutation = useMutation({
    mutationFn: () =>
      API.createLookalikeModelBatch({ name: name.trim(), suppressSeed }),
    onSuccess: async (batch) => {
      await queryClient.invalidateQueries({ queryKey: ["lookalike-model-batches"] });
      setCreatedBatch(batch);
      setStep("upload");
      toast.success("Batch created.");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to create batch."),
  });

  const seedUploadMutation = useMutation({
    mutationFn: ({ datasetId, file }: { datasetId: string; file: File }) =>
      API.uploadDatasetFile(datasetId, file),
    onSuccess: () => toast.success("Seed data uploaded."),
    onError: (err: Error) => toast.error(err.message || "Failed to upload seed data."),
  });

  const taxonomyUploadMutation = useMutation({
    mutationFn: ({ datasetId, file }: { datasetId: string; file: File }) =>
      new Promise<void>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            const csv = e.target?.result as string;
            await API.uploadDatasetTaxonomyCsv(datasetId, csv);
            resolve();
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = () => reject(new Error("Failed to read file."));
        reader.readAsText(file);
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["lookalike-model-batches"] }),
        queryClient.invalidateQueries({ queryKey: ["lookalike-model-batch", staleBatch?._id] }),
      ]);
      toast.success("Metadata CSV uploaded. Models are being created.");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to upload taxonomy."),
  });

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
      title={activeStep === "form" ? "New Batch Process" : (activeBatch?.name ?? "Batch Process")}
      description={
        activeStep === "form"
          ? "Create a multi-seed lookalike model batch."
          : "Upload a metadata CSV and seed data to generate models."
      }
      open={open}
      onOpenChange={handleOpenChange}
      wrapperClassName="max-w-2xl"
      autoFocus
    >
      {activeStep === "form" ? (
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
              placeholder="Enter batch name"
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
              Create Batch
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="rounded-lg border border-neutral-400 p-4 space-y-2 text-sm">
            <div>
              <span className="font-semibold">Name:</span> {activeBatch?.name}
            </div>
            <div>
              <span className="font-semibold">Status:</span>{" "}
              {activeBatch?.status}
            </div>
            {activeBatch?.lookalikeModelIds?.length ? (
              <div>
                <span className="font-semibold">Models:</span>{" "}
                {activeBatch.lookalikeModelIds.length}
              </div>
            ) : null}
          </div>

          {activeBatch?.datasetId && (
            <>
              <div className="rounded-lg border border-neutral-400 p-4 space-y-2">
                <p className="text-sm font-medium">Dataset ID</p>
                <div className="flex items-center gap-2">
                  <Input
                    name="dataset_id"
                    value={activeBatch.datasetId}
                    disabled
                    className="flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => copyToClipboard(activeBatch.datasetId)}
                    className="shrink-0"
                  >
                    <Copy size={18} />
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-neutral-400 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Step 1 — Upload Metadata CSV</p>
                  {(activeBatch.taxonomyIds?.length ?? 0) > 0 && (
                    <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                      <CheckCircle size={13} />
                      Uploaded
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-300">
                  Upload the CSV mapping seeds to model names. This triggers model
                  creation for each seed.
                </p>
                {(activeBatch.taxonomyIds?.length ?? 0) > 0 ? (
                  <p className="text-xs text-neutral-300 italic">
                    To change the metadata, create a new batch.
                  </p>
                ) : (
                  <UploadBox
                    loading={taxonomyUploadMutation.isPending}
                    supportedExtensions={["csv"]}
                    onSelect={(file) =>
                      taxonomyUploadMutation.mutate({
                        datasetId: activeBatch.datasetId!,
                        file,
                      })
                    }
                  />
                )}
              </div>

              <div className={`rounded-lg border p-4 space-y-3 transition-opacity ${(activeBatch.taxonomyIds?.length ?? 0) > 0 ? "border-neutral-400" : "border-neutral-500 opacity-40 pointer-events-none select-none"}`}>
                <p className="text-sm font-medium">Step 2 — Upload Seed Data</p>
                <p className="text-xs text-neutral-300">
                  Upload a file containing seed IDs for all seeds in this batch.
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
                  loading={seedUploadMutation.isPending}
                  onSelect={(file) =>
                    seedUploadMutation.mutate({
                      datasetId: activeBatch.datasetId!,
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
              disabled={
                seedUploadMutation.isPending || taxonomyUploadMutation.isPending
              }
            >
              Close
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
