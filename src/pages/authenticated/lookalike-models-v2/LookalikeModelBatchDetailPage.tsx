import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { ArrowLeft, CheckCircle, ChevronDown, ChevronUp, Copy, Download, FileText, Loader2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link, useLocation, useNavigate, useParams } from "react-router";

import ListViewPageLayout from "@/components/ListViewPageLayout";
import SimpleTable, { type Column } from "@/components/SimpleTable";
import { SimpleTabs } from "@/components/SimpleTabs";
import { StatusBadge } from "@/components/StatusBadge";
import UploadBox from "@/components/UploadBox";
import { API } from "@/lib/services/api";
import { datasetStatusToIntent, lookalikeModelV2StatusToIntent } from "@/lib/statusIntentMaps";
import type { Conversation } from "@/models/Conversation";
import type { LookalikeModelBatch, LookalikeModelV2 } from "@/models/LookalikeModelV2";

type Tab = "configuration" | "taxonomy-audiences" | "models";

function ConfigurationTab({ batch }: { batch: LookalikeModelBatch }) {
  const queryClient = useQueryClient();
  const metadataUploaded = (batch.taxonomyIds?.length ?? 0) > 0;
  const [showMetadataUpload, setShowMetadataUpload] = useState(!metadataUploaded);
  const [showSeedUpload, setShowSeedUpload] = useState(false);

  const copyToClipboard = async (text?: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard.");
    } catch {
      toast.error("Failed to copy.");
    }
  };

  const { data: dataset } = useQuery({
    queryKey: ["dataset", batch.datasetId],
    queryFn: () => API.loadDataset(batch.datasetId!),
    enabled: !!batch.datasetId,
  });

  const s3Path = dataset?.s3StorageLocation
    ? dataset.s3StorageLocation.replace("YYYYMMDD", dayjs().format("YYYYMMDD"))
    : undefined;

  const { data: s3Size, isLoading: isS3SizeLoading } = useQuery({
    queryKey: ["dataset-s3-size", batch.datasetId],
    queryFn: () => API.getDatasetS3Size({ dataset_id: batch.datasetId! }),
    enabled: !!batch.datasetId && metadataUploaded,
  });

  const hasUploadedSeedData = (s3Size?.bytes || 0) > 0;

  useEffect(() => {
    if (s3Size !== undefined && !hasUploadedSeedData) {
      setShowSeedUpload(true);
    }
  }, [s3Size, hasUploadedSeedData]);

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
        queryClient.invalidateQueries({ queryKey: ["lookalike-model-batch", batch._id] }),
        queryClient.invalidateQueries({ queryKey: ["dataset", batch.datasetId] }),
      ]);
      toast.success("Metadata CSV uploaded. Upload your seed data in the next step for the models to be processed.");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to upload metadata CSV."),
  });

  const seedUploadMutation = useMutation({
    mutationFn: ({ datasetId, file }: { datasetId: string; file: File }) =>
      API.uploadDatasetFile(datasetId, file),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["dataset-s3-size", batch.datasetId] });
      toast.success("Seed data uploaded successfully.");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to upload seed data."),
  });

  return (
    <div className="mt-4 mx-4 flex flex-col gap-4">
      {/* Batch details */}
      <div className="border border-neutral-400 rounded-md p-6 grid grid-cols-[7rem_1fr] gap-x-4 gap-y-2 text-small items-baseline">
        <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Status</span>
        <span>{batch.status}</span>

        {batch.createdAt && (
          <>
            <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Created At</span>
            <span>{dayjs(batch.createdAt).format("MMM D, YYYY")}</span>
          </>
        )}

        {batch.createdBy?.email && (
          <>
            <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Created By</span>
            <span>{batch.createdBy.email}</span>
          </>
        )}

        {batch.datasetId && (
          <>
            <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Dataset</span>
            <Link to={`/datasets/${batch.datasetId}`} className="text-purple-500 hover:underline font-medium">
              {dataset?.name ?? batch.datasetId}
            </Link>
          </>
        )}

      </div>

      {/* Step 1 — Metadata CSV */}
      {batch.datasetId && (
        <div className="border border-neutral-400 rounded-md divide-y divide-neutral-400">
          <button
            type="button"
            onClick={() => setShowMetadataUpload((v) => !v)}
            className="flex items-center gap-3 p-6 text-left w-full outline-none"
          >
            <div className="flex items-center justify-center w-8 h-8 rounded-md border border-gray-300 shrink-0">
              <FileText size={15} className="text-gray-500" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-small">
                {metadataUploaded ? "Metadata CSV" : "Step 1 — Upload Metadata CSV"}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                {metadataUploaded
                  ? `${dataset?.taxonomyData?.length ?? batch.taxonomyIds?.length} seeds configured`
                  : "Upload the CSV mapping seeds to model names."
                }
              </p>
            </div>
            {metadataUploaded && (
              <span className="flex items-center gap-1 text-xs text-green-600 font-medium shrink-0">
                <CheckCircle size={13} />
                Uploaded
              </span>
            )}
            {showMetadataUpload
              ? <ChevronUp size={15} className="text-neutral-400 shrink-0" />
              : <ChevronDown size={15} className="text-neutral-400 shrink-0" />
            }
          </button>

          {showMetadataUpload && (
            <div className="px-6 pb-6 pt-4 flex flex-col gap-2">
              {metadataUploaded ? (
                <>
                  <p className="text-xs text-gray-400 italic">
                    To change the metadata, create a new batch.
                  </p>
                  {dataset?.taxonomyData && dataset.taxonomyData.length > 0 && (
                    <div className="-mx-4 -mt-2">
                      <SimpleTable
                        columns={[
                          { key: "taxonomy", label: "Taxonomy" },
                          { key: "seedId", label: "Seed ID" },
                          { key: "modelName", label: "Model Name" },
                          { key: "size", label: "Size", render: (v) => v ? Number(String(v).replace(/,/g, "")).toLocaleString() : "—" },
                        ]}
                        data={dataset.taxonomyData}
                      />
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="flex flex-col gap-2 text-xs text-gray-500">
                    <p>Upload a CSV that maps each seed to a model name, audience size, and taxonomy category. Each row becomes a separate lookalike model.</p>
                    <div className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1 mt-1">
                      <span className="font-mono font-medium text-gray-700">seed_id</span>
                      <span>A unique identifier for the seed (e.g. <span className="font-mono">10001</span>)</span>
                      <span className="font-mono font-medium text-gray-700">model_name</span>
                      <span>Display name for the model (e.g. <span className="font-mono">Auto Enthusiasts</span>)</span>
                      <span className="font-mono font-medium text-gray-700">size</span>
                      <span>Target audience size (e.g. <span className="font-mono">5000000</span>)</span>
                      <span className="font-mono font-medium text-gray-700">taxonomy</span>
                      <span>Category grouping for the model (e.g. <span className="font-mono">Auto</span>)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const csv = [
                          "seed_id,model_name,size,taxonomy",
                          "10001,Auto Enthusiasts,5000000,Auto",
                          "10002,Luxury Car Buyers,3000000,Auto",
                          "10003,Frequent Travelers,8000000,Travel",
                          "10004,Business Travelers,4000000,Travel",
                          "10005,Tech Shoppers,6000000,Electronics",
                        ].join("\n");
                        const blob = new Blob([csv], { type: "text/csv" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = "metadata_sample.csv";
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="flex items-center gap-1.5 w-fit text-purple-500 hover:text-purple-700 font-medium mt-1"
                    >
                      <Download size={13} />
                      Download sample CSV
                    </button>
                  </div>
                  <UploadBox
                    loading={taxonomyUploadMutation.isPending}
                    supportedExtensions={["csv"]}
                    onSelect={(file) =>
                      taxonomyUploadMutation.mutate({ datasetId: batch.datasetId!, file })
                    }
                  />
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 2 — Seed Data */}
      {batch.datasetId && (
        <div
          className={`border rounded-md divide-y transition-opacity ${
            metadataUploaded
              ? "border-neutral-400 divide-neutral-400"
              : "border-neutral-300 divide-neutral-300 opacity-40 pointer-events-none select-none"
          }`}
        >
          {/* Header row */}
          <button
            type="button"
            onClick={() => setShowSeedUpload((v) => !v)}
            className="flex items-center gap-3 p-6 text-left w-full outline-none"
          >
            <div className="flex items-center justify-center w-8 h-8 rounded-md border border-gray-300 shrink-0">
              {isS3SizeLoading
                ? <Loader2 size={15} className="animate-spin text-gray-400" />
                : <Upload size={15} className="text-gray-500" />
              }
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-small">
                {hasUploadedSeedData ? "Upload Additional Seed Data" : metadataUploaded ? "Next Step — Upload Seed Data" : "Step 2 — Upload Seed Data"}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                {isS3SizeLoading
                  ? "Checking uploaded data…"
                  : hasUploadedSeedData
                  ? `${s3Size?.mb?.toFixed(2)} MB already uploaded — click to add more`
                  : "Upload a file containing seed IDs for all seeds in this batch."
                }
              </p>
            </div>
            {!isS3SizeLoading && hasUploadedSeedData && (
              <span className="flex items-center gap-1 text-xs text-green-600 font-medium shrink-0">
                <CheckCircle size={13} />
                Uploaded
              </span>
            )}
            {showSeedUpload
              ? <ChevronUp size={15} className="text-neutral-400 shrink-0" />
              : <ChevronDown size={15} className="text-neutral-400 shrink-0" />
            }
          </button>

          {showSeedUpload && (
            <div className="px-6 pb-6 pt-4 flex flex-col gap-4">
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
                  <div className="flex flex-col gap-1.5 text-xs text-gray-400">
                    {hasUploadedSeedData && (
                      <span className="font-semibold">Seed data has already been uploaded — you don't need to upload more unless you'd like to add additional data.</span>
                    )}
                    <span>
                      To upload manually, add your seed data files to this S3 path. For example, if your file is named <code className="font-mono">my_ids.csv</code>, the full path would be <code className="font-mono">{s3Path}/my_ids.csv</code>.
                    </span>
                  </div>
                </div>
              )}
              <UploadBox
                loading={seedUploadMutation.isPending}
                onSelect={(file) =>
                  seedUploadMutation.mutate({ datasetId: batch.datasetId!, file })
                }
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TaxonomyAudiencesTab({ batchId }: { batchId: string }) {
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ["conversations", { batchId }],
    queryFn: () => API.getConversationsByBatchId(batchId),
  });

  const columns: Column<Conversation>[] = [
    { key: "name", label: "Name" },
    {
      key: "createdAt",
      label: "Created",
      render: (value) => {
        const d = dayjs(value as string);
        return d.isValid() ? d.format("MMM D, YYYY") : "—";
      },
    },
    {
      key: "createdBy",
      label: "Created By",
      render: (value) => (value as { email?: string } | null)?.email ?? "—",
    },
    {
      key: "updatedAt",
      label: "Updated",
      render: (value) => {
        const d = dayjs(value as string);
        return d.isValid() ? d.format("MMM D, YYYY") : "—";
      },
    },
    {
      key: "updatedBy",
      label: "Updated By",
      render: (value) => (value as { email?: string } | null)?.email ?? "—",
    },
  ];

  return (
    <SimpleTable<Conversation>
      columns={columns}
      data={data?.items}
      loading={isLoading}
      error={error?.message}
      emptyMessage="No taxonomy audiences linked to this batch yet."
      onRowClick={(row) => navigate(`/conversations/${row._id}/assistant`)}
    />
  );
}

function ModelsTab({ batchId }: { batchId: string }) {
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ["lookalike-models-v2", { batchId }],
    queryFn: () => API.listLookalikeModelsV2({ batchId }),
  });

  const columns: Column<LookalikeModelV2>[] = [
    { key: "name", label: "Name" },
    { key: "category", label: "Category" },
    {
      key: "status",
      label: "Status",
      render: (value) => (
        <StatusBadge intent={lookalikeModelV2StatusToIntent(String(value ?? ""))}>
          {String(value ?? "—")}
        </StatusBadge>
      ),
    },
    {
      key: "createdAt",
      label: "Created",
      render: (value) => {
        if (!value) return "—";
        const d = dayjs(value as string);
        return d.isValid() ? d.format("MMM D, YYYY") : "—";
      },
    },
  ];

  return (
    <SimpleTable<LookalikeModelV2>
      columns={columns}
      data={data?.items}
      loading={isLoading}
      error={error?.message}
      emptyMessage="No models linked to this batch yet."
      onRowClick={(row) => navigate(`/lookalike-models/${row._id}`)}
    />
  );
}

export default function LookalikeModelBatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navState = location.state as { fromTab?: string; fromPage?: number } | null;
  const fromTab = navState?.fromTab;
  const fromPage = navState?.fromPage;
  const [activeTab, setActiveTab] = useState<Tab>("configuration");

  const { data: batch, isLoading } = useQuery({
    queryKey: ["lookalike-model-batch", id],
    queryFn: () => API.getLookalikeModelBatch(id!),
    enabled: !!id,
  });

  const header = batch && (
    <div className="flex flex-row items-center gap-3 w-full flex-wrap">
      <div className="flex flex-row items-center gap-2 flex-wrap min-w-0">
        <Link
          to={fromTab ? `/lookalike-models?tab=${fromTab}${fromPage && fromPage > 1 ? `&batchesPage=${fromPage}` : ""}` : "/lookalike-models"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-50 text-neutral-300 hover:text-neutral-100 transition-colors shrink-0"
          aria-label="Back to Lookalike Models list"
          title="Back"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <span className="text-h5 sb shrink-0">Lookalike Models</span>
        <span className="shrink-0 text-neutral-300" aria-hidden>
          &gt;
        </span>
        <span className="text-h5 sb shrink-0">Batches</span>
        <span className="shrink-0 text-neutral-300" aria-hidden>
          &gt;
        </span>
        <span
          className="min-w-0 truncate text-h5 sb text-neutral-100"
          title={batch.name}
        >
          {batch.name}
        </span>
        <StatusBadge
          intent={datasetStatusToIntent(batch.status)}
          className="shrink-0"
        >
          {batch.status}
        </StatusBadge>
      </div>
    </div>
  );

  return (
    <ListViewPageLayout header={header ?? <div />}>
      <div>
        {isLoading ? (
          <div className="flex items-center gap-2 text-small px-4 pt-4">
            <Loader2 size={16} className="animate-spin" />
            Loading…
          </div>
        ) : !batch ? (
          <p className="text-small text-gray-500 px-4 pt-4">Batch not found.</p>
        ) : (
          <>
            <div className="px-4 pt-4">
              <SimpleTabs<Tab>
                className="mt-2"
                options={[
                  { label: "Configuration", value: "configuration" },
                  { label: "Models", value: "models" },
                  { label: "Audiences", value: "taxonomy-audiences" },
                ]}
                active={activeTab}
                onClick={setActiveTab}
              />
            </div>

            {activeTab === "configuration" && <ConfigurationTab batch={batch} />}

            {activeTab === "taxonomy-audiences" && <TaxonomyAudiencesTab batchId={batch._id} />}

            {activeTab === "models" && <ModelsTab batchId={batch._id} />}
          </>
        )}
      </div>
    </ListViewPageLayout>
  );
}
