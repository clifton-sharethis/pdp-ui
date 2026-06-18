import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { ArrowLeft, CheckCircle, ChevronDown, ChevronUp, Copy, Download, Loader2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link, useLocation, useParams } from "react-router";

import ListViewPageLayout from "@/components/ListViewPageLayout";
import { ModelReportPlotGrid } from "@/components/ModelReportPlotGrid";
import { SimpleTabs } from "@/components/SimpleTabs";
import { StatusBadge } from "@/components/StatusBadge";
import UploadBox from "@/components/UploadBox";
import { API } from "@/lib/services/api";
import { lookalikeModelV2StatusToIntent } from "@/lib/statusIntentMaps";
import triggerDownload from "@/lib/utils/triggerDownload";

import { LookalikeModelDeliveryTab } from "./LookalikeModelDeliveryTab";
import { LookalikeModelInsightsPanel } from "./LookalikeModelInsightsPanel";

type Tab = "configuration" | "reports" | "insights" | "deliveries";

export default function LookalikeModelV2DetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navState = location.state as { fromTab?: string; fromPage?: number } | null;
  const fromTab = navState?.fromTab;
  const fromPage = navState?.fromPage;
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("configuration");
  const [showUpload, setShowUpload] = useState(false);

  const { data: model, isLoading: isModelLoading } = useQuery({
    queryKey: ["lookalike-model-v2", id],
    queryFn: () => API.getLookalikeModelV2(id!),
    enabled: !!id,
  });

  const { data: dataset } = useQuery({
    queryKey: ["dataset", model?.datasetId],
    queryFn: () => API.loadDataset(model!.datasetId!),
    enabled: !!model?.datasetId,
  });

  const { data: batch } = useQuery({
    queryKey: ["lookalike-model-batch", model?.batchId],
    queryFn: () => API.getLookalikeModelBatch(model!.batchId!),
    enabled: !!model?.batchId,
  });

  const { data: s3Size, isLoading: isS3SizeLoading } = useQuery({
    queryKey: ["dataset-s3-size", model?.datasetId],
    queryFn: () => API.getDatasetS3Size({ dataset_id: model!.datasetId! }),
    enabled: !!model?.datasetId,
  });

  const uploadMutation = useMutation({
    mutationFn: ({ datasetId, file }: { datasetId: string; file: File }) =>
      API.uploadDatasetFile(datasetId, file),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["lookalike-models-v2"] }),
        queryClient.invalidateQueries({ queryKey: ["dataset-s3-size", model?.datasetId] }),
      ]);
      toast.success("Seed data uploaded successfully.");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to upload file."),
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

  const hasUploadedData = (s3Size?.bytes || 0) > 0;

  useEffect(() => {
    if (s3Size !== undefined && !hasUploadedData) {
      setShowUpload(true);
    }
  }, [s3Size, hasUploadedData]);

  const { data: reportDataset } = useQuery({
    queryKey: ["dataset", model?.datasetId],
    queryFn: () => API.loadDataset(model!.datasetId!),
    enabled: activeTab === "reports" && !!model?.datasetId,
  });

  const reportSeedId = model?.seedId &&
    reportDataset?.metadata?.modelReportsGenerated?.[model.seedId]
      ? model.seedId
      : undefined;

  const hasModelReport = !!reportSeedId;

  const handleDownloadGain = async () => {
    if (!reportSeedId || !model?.datasetId) return;
    const toastId = "gain-download";
    try {
      toast.loading("Generating gain.csv…", { id: toastId });
      const { blob, filename } = await API.downloadModelGainCsv(model.datasetId, reportSeedId);
      triggerDownload(blob, filename || "gain.csv");
      toast.success("Download started", { id: toastId });
    } catch (e) {
      toast.error((e as Error).message || "Failed to download gain.csv", { id: toastId });
    }
  };

  const s3Path = dataset?.s3StorageLocation
    ? dataset.s3StorageLocation.replace("YYYYMMDD", dayjs().format("YYYYMMDD"))
    : undefined;

  const header = model && (
    <div className="flex flex-row items-center gap-3 w-full flex-wrap">
      <div className="flex flex-row items-center gap-2 flex-wrap min-w-0">
        <Link
          to={fromTab ? `/lookalike-models?tab=${fromTab}${fromPage && fromPage > 1 ? `&modelsPage=${fromPage}` : ""}` : "/lookalike-models"}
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
        <span
          className="min-w-0 truncate text-h5 sb text-neutral-100"
          title={model.name}
        >
          {model.name}
        </span>
        <StatusBadge
          intent={lookalikeModelV2StatusToIntent(model.status)}
          className="shrink-0"
        >
          {model.status}
        </StatusBadge>
        {model.category && (
          <span className="shrink-0 text-sm text-gray-500">{model.category}</span>
        )}
      </div>
    </div>
  );

  return (
    <ListViewPageLayout header={header ?? <div />}>
      <div>
        {isModelLoading ? (
          <div className="flex items-center gap-2 text-small px-4 pt-4">
            <Loader2 size={16} className="animate-spin" />
            Loading…
          </div>
        ) : !model ? (
          <p className="text-small text-gray-500 px-4 pt-4">Model not found.</p>
        ) : (
          <>
            <div className="px-4 pt-4">
            <SimpleTabs<Tab>
              className="mt-2"
              options={[
                { label: "Configuration", value: "configuration" },
                { label: "Model Report", value: "reports" },
                { label: "Insights", value: "insights" },
                { label: "Deliveries", value: "deliveries" },
              ]}
              active={activeTab}
              onClick={setActiveTab}
            />
            </div>

            {activeTab === "configuration" && model.datasetId && (
              model.category === "Multi Seed Data" ? (
                <div className="mt-4 mx-4 border border-neutral-400 rounded-md p-6 grid grid-cols-[7rem_1fr] gap-x-4 gap-y-2 text-small items-baseline">
                  <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Status</span>
                  <span>{model.status}</span>

                  {model.createdAt && (
                    <>
                      <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Created At</span>
                      <span>{dayjs(model.createdAt).format("MMM D, YYYY")}</span>
                    </>
                  )}

                  {model.createdBy?.email && (
                    <>
                      <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Created By</span>
                      <span>{model.createdBy.email}</span>
                    </>
                  )}

                  <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Dataset</span>
                  <Link
                    to={`/datasets/${model.datasetId}`}
                    className="text-purple-500 hover:underline font-medium"
                  >
                    {dataset?.name ?? model.datasetId}
                  </Link>

                  {model.batchId && (
                    <>
                      <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Batch</span>
                      <Link
                        to={`/lookalike-models/batches/${model.batchId}`}
                        className="text-purple-500 hover:underline font-medium"
                      >
                        {batch?.name ?? model.batchId}
                      </Link>
                    </>
                  )}
                </div>
              ) : (
                <div className="mt-4 mx-4 flex flex-col gap-4">
                  {/* Dataset info */}
                  <div className="border border-neutral-400 rounded-md p-6 grid grid-cols-[7rem_1fr] gap-x-4 gap-y-2 text-small items-baseline">
                    <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Status</span>
                    <span>{model.status}</span>

                    {model.createdAt && (
                      <>
                        <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Created At</span>
                        <span>{dayjs(model.createdAt).format("MMM D, YYYY")}</span>
                      </>
                    )}

                    {model.createdBy?.email && (
                      <>
                        <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Created By</span>
                        <span>{model.createdBy.email}</span>
                      </>
                    )}

                    <span className="text-gray-500 font-medium uppercase tracking-wide text-xs">Dataset</span>
                    <Link
                      to={`/datasets/${model.datasetId}`}
                      className="text-purple-500 hover:underline font-medium"
                    >
                      {dataset?.name ?? model.datasetId}
                    </Link>
                  </div>

                  {/* Upload section */}
                  <div className="border border-neutral-400 rounded-md divide-y divide-neutral-400">
                    <button
                      type="button"
                      onClick={() => setShowUpload((v) => !v)}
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
                          {hasUploadedData ? "Upload Additional Data" : "Upload Seed Data"}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {isS3SizeLoading
                            ? "Checking uploaded data…"
                            : hasUploadedData
                            ? `${s3Size?.mb?.toFixed(2)} MB already uploaded — click to add more`
                            : "No data uploaded yet. Click to add your seed file."
                          }
                        </p>
                      </div>
                      {!isS3SizeLoading && hasUploadedData && (
                        <span className="flex items-center gap-1 text-xs text-green-600 font-medium shrink-0">
                          <CheckCircle size={13} />
                          Uploaded
                        </span>
                      )}
                      {showUpload
                        ? <ChevronUp size={15} className="text-neutral-400 shrink-0" />
                        : <ChevronDown size={15} className="text-neutral-400 shrink-0" />
                      }
                    </button>

                    {showUpload && (
                      <div className="px-6 pb-6 pt-4 flex flex-col gap-4">
                        {s3Path && (
                          <div className="flex flex-col gap-1.5">
                            <p className="text-sm font-medium text-gray-700">
                              Upload your seed data directly to the S3 path, or use the file selector below.
                            </p>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide shrink-0">Upload Path</span>
                              <span className="font-mono text-xs text-gray-700 truncate" title={s3Path}>
                                {s3Path}
                              </span>
                              <button
                                type="button"
                                onClick={() => copyToClipboard(s3Path)}
                                className="shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
                              >
                                <Copy size={12} />
                              </button>
                            </div>
                            <div className="flex flex-col gap-1.5 text-xs text-gray-400">
                              {hasUploadedData && (
                                <span className="font-semibold">Seed data has already been uploaded — you don't need to upload more unless you'd like to add additional data.</span>
                              )}
                              <span>
                                To upload manually, add your seed data files to this S3 path. For example, if your file is named <code className="font-mono">my_ids.csv</code>, the full path would be <code className="font-mono">{s3Path}/my_ids.csv</code>.
                              </span>
                            </div>
                          </div>
                        )}
                        <UploadBox
                          loading={uploadMutation.isPending}
                          onSelect={(file) =>
                            uploadMutation.mutate({ datasetId: model.datasetId!, file })
                          }
                        />
                      </div>
                    )}
                  </div>
                </div>
              )
            )}

            {activeTab === "reports" && (
              <div className="mt-4 mx-4">
                {!model?.seedId ? (
                  <p className="text-small text-gray-500">No seed ID associated with this model.</p>
                ) : !hasModelReport ? (
                  <p className="text-small text-gray-500">No model report available yet. Reports are generated after scoring completes.</p>
                ) : reportSeedId ? (
                  <div className="flex flex-col gap-4">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleDownloadGain}
                        className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                      >
                        <Download size={14} />
                        Download Gain Table
                      </button>
                    </div>
                    <ModelReportPlotGrid
                      datasetId={model.datasetId!}
                      seedId={reportSeedId}
                      isExpanded={true}
                    />
                  </div>
                ) : null}
              </div>
            )}

            {activeTab === "insights" && (
              model.category === "Multi Seed Data" ? (
                <div className="mt-4 mx-4">
                  <p className="text-small text-gray-500">
                    Insights for models created through batch processes are unavailable. This functionality will be available in a future version.
                  </p>
                </div>
              ) : !model.dataSource?._id ? (
                <div className="mt-4 mx-4">
                  <p className="text-small text-gray-500">
                    Insights are unavailable — this model's data source has not finished processing yet.
                  </p>
                </div>
              ) : (
                <div className="mt-4 px-4 flex flex-col min-h-0">
                  <LookalikeModelInsightsPanel model={model} />
                </div>
              )
            )}

            {activeTab === "deliveries" && (
              <LookalikeModelDeliveryTab model={model} />
            )}
          </>
        )}
      </div>
    </ListViewPageLayout>
  );
}
