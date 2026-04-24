import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Copy, Download } from "lucide-react";
import { toast } from "sonner";

import Button from "@/components/Button";
import Checkbox from "@/components/Checkbox";
import { Input } from "@/components/Input";
import { ModelReportPlotGrid } from "@/components/ModelReportPlotGrid";
import Modal from "@/components/Modal";
import { SimpleTabOption, SimpleTabs } from "@/components/SimpleTabs";
import UploadBox from "@/components/UploadBox";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { API } from "@/lib/services/api";
import triggerDownload from "@/lib/utils/triggerDownload";

type LookalikeModel = {
  _id: string;
  modelName?: string;
  description?: string;
  status?: string;
  createdAt?: string;
  createdBy?: { email?: string };
  s3StorageLocation?: string;
  metadata?: {
    modelReportsGenerated?: Record<string, boolean>;
  };
};

type LookalikeModelDelivery = {
  modelKey: string;
  modelName?: string;
  percentile?: number;
  status?: string;
  createdAt?: string;
  createdBy?: { email?: string };
};

type DatasetS3Size = {
  bytes: number;
  mb: number;
  gb: number;
};

const PAGE_SIZE = 5;
const MANAGE_TAB_DATA = "data";
const MANAGE_TAB_MODEL_REPORT = "model-report";

type ManageTab = typeof MANAGE_TAB_DATA | typeof MANAGE_TAB_MODEL_REPORT;

const SectionCard = ({
  title,
  headers,
  children,
}: {
  title: string;
  headers: string[];
  children: React.ReactNode;
}) => {
  return (
    <div className="mb-8">
      <div className="mb-3 text-sm font-semibold text-[#6B6B95]">{title}</div>

      <div className="overflow-hidden rounded-xl border border-[#E7E7EF] bg-white">
        <div
          className="grid items-center border-b border-[#ECECF3] px-6 py-4 text-sm font-semibold text-[#23233A]"
          style={{
            gridTemplateColumns: `repeat(${headers.length}, minmax(0, 1fr))`,
          }}
        >
          {headers.map((header) => (
            <div key={header}>{header}</div>
          ))}
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
};

const TableRow = ({
  columns,
  onClick,
  clickable = false,
}: {
  columns: React.ReactNode[];
  onClick?: () => void;
  clickable?: boolean;
}) => {
  return (
    <div
      className={[
        "grid items-center border-b border-[#F1F1F6] px-6 py-4 text-sm text-[#2B2B3A] last:border-b-0",
        clickable ? "cursor-pointer hover:bg-[#FAFAFD]" : "hover:bg-[#FAFAFD]",
      ].join(" ")}
      style={{
        gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
      }}
      onClick={onClick}
    >
      {columns.map((column, index) => (
        <div key={index} className="min-w-0 truncate">
          {column}
        </div>
      ))}
    </div>
  );
};

const EmptyState = ({ text }: { text: string }) => (
  <div className="px-6 py-6 text-sm text-[#7B7B94]">{text}</div>
);

const LoadingState = ({ text }: { text: string }) => (
  <div className="px-6 py-6 text-sm text-[#7B7B94]">{text}</div>
);

const StatusText = ({ status }: { status?: string }) => (
  <span className="capitalize">{status || "-"}</span>
);

const Pagination = ({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) => {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-end gap-2 border-t border-[#ECECF3] px-6 py-4">
      <button
        type="button"
        className="rounded-md border border-[#D9D9E3] px-3 py-1.5 text-sm text-[#2B2B3A] disabled:cursor-not-allowed disabled:opacity-50"
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
      >
        Previous
      </button>

      <span className="text-sm text-[#6B6B95]">
        Page {page} of {totalPages}
      </span>

      <button
        type="button"
        className="rounded-md border border-[#D9D9E3] px-3 py-1.5 text-sm text-[#2B2B3A] disabled:cursor-not-allowed disabled:opacity-50"
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages}
      >
        Next
      </button>
    </div>
  );
};

const formatCreatedAt = (value?: string) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString();
};

const copyToClipboard = async (text?: string) => {
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard.");
  } catch {
    toast.error("Failed to copy to clipboard.");
  }
};

const LookalikeModelsPage = ({ initialCreateOpen = false }: { initialCreateOpen?: boolean }) => {
  const queryClient = useQueryClient();
  const featureFlags = useOrganizationFeatureFlags();
  const { data: currentOrganization } = useCurrentOrganization();
  const organizationId = currentOrganization?.organization?._id;

  const [search, setSearch] = useState("");
  const [lookalikeModelsPage, setLookalikeModelsPage] = useState(1);
  const [lookalikeModelDeliveriesPage, setLookalikeModelDeliveriesPage] =
    useState(1);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(initialCreateOpen);
  const [newModelName, setNewModelName] = useState("");
  const [newModelDescription, setNewModelDescription] = useState("");
  const [newModelSuppressSeedIds, setNewModelSuppressSeedIds] = useState(true);
  const [createdModel, setCreatedModel] = useState<LookalikeModel | null>(null);

  const [selectedModel, setSelectedModel] = useState<LookalikeModel | null>(
    null
  );
  const [isManageModelModalOpen, setIsManageModelModalOpen] = useState(false);
  const [activeManageTab, setActiveManageTab] =
    useState<ManageTab>(MANAGE_TAB_DATA);

  const { data: lookalikeModels = [], isLoading: isLookalikeModelsLoading } =
    useQuery({
      queryKey: ["lookalike-models"],
      queryFn: async () => {
        const response = await API.getLookalikeModels({});
        return Array.isArray(response.items) ? response.items : [];
      },
    });

  const {
    data: lookalikeModelDeliveries = [],
    isLoading: isLookalikeModelDeliveriesLoading,
  } = useQuery({
    queryKey: ["lookalike-model-deliveries", organizationId],
    queryFn: async () => {
      const response = await API.getLookalikeModelDeliveriesForOrganization({
        organization_id: organizationId as string,
      });
      return Array.isArray(response.items) ? response.items : [];
    },
    enabled: !!organizationId,
  });

  const {
    data: selectedModelS3Size,
    isLoading: isSelectedModelS3SizeLoading,
  } = useQuery<DatasetS3Size>({
    queryKey: ["dataset-s3-size", selectedModel?._id],
    queryFn: async () => {
      return API.getDatasetS3Size({
        dataset_id: selectedModel?._id as string,
      });
    },
    enabled: !!selectedModel?._id && isManageModelModalOpen,
  });

  const hasSelectedModelReport = !!selectedModel?.metadata?.modelReportsGenerated?.[
    selectedModel?._id || ""
  ];

  const manageTabOptions = useMemo<SimpleTabOption<ManageTab>[]>(() => {
    const tabs: SimpleTabOption<ManageTab>[] = [
      { label: "Data", value: MANAGE_TAB_DATA },
    ];

    if (hasSelectedModelReport) {
      tabs.push({ label: "Model Report", value: MANAGE_TAB_MODEL_REPORT });
    }

    return tabs;
  }, [hasSelectedModelReport]);

  useEffect(() => {
    if (!hasSelectedModelReport && activeManageTab === MANAGE_TAB_MODEL_REPORT) {
      setActiveManageTab(MANAGE_TAB_DATA);
    }
  }, [hasSelectedModelReport, activeManageTab]);

  const resetCreateModal = () => {
    setNewModelName("");
    setNewModelDescription("");
    setNewModelSuppressSeedIds(true);
    setCreatedModel(null);
  };

  const handleCreateModalOpenChange = (open: boolean) => {
    setIsCreateModalOpen(open);

    if (!open) {
      resetCreateModal();
    }
  };

  const handleManageModelModalOpenChange = (open: boolean) => {
    setIsManageModelModalOpen(open);

    if (!open) {
      setSelectedModel(null);
      setActiveManageTab(MANAGE_TAB_DATA);
    }
  };

  const createLookalikeModelMutation = useMutation({
    mutationFn: async ({
      name,
      description,
      suppressSeedIds,
    }: {
      name: string;
      description: string;
      suppressSeedIds: boolean;
    }) => {
      const createdDataset = await API.createLookalikeModel({ name });

      const datasetId =
        createdDataset?._id ||
        createdDataset?.item?._id ||
        createdDataset?.dataset?._id;

      if (!datasetId) {
        throw new Error("Failed to determine dataset id.");
      }

      return API.updateLookalikeModel({
        dataset_id: datasetId,
        description,
        name,
        suppressSeedIds,
        turbo: featureFlags.dataset_turbo_mode || false
      });
    },
    onSuccess: async (model) => {
      await queryClient.invalidateQueries({ queryKey: ["lookalike-models"] });
      setCreatedModel(model);
      toast.success("Lookalike model created successfully.");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Failed to create lookalike model.");
    },
  });

  const uploadDatasetFileMutation = useMutation({
    mutationFn: async ({
      datasetId,
      file,
    }: {
      datasetId: string;
      file: File;
    }) => {
      return API.uploadDatasetFile(datasetId, file);
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["lookalike-models"] });
      await queryClient.invalidateQueries({
        queryKey: ["dataset-s3-size", variables.datasetId],
      });
      toast.success("Dataset file uploaded successfully.");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Failed to upload dataset file.");
    },
  });

  const normalizedSearch = search.trim().toLowerCase();

  const filteredLookalikeModels = useMemo(() => {
    return lookalikeModels.filter((model: LookalikeModel) =>
      (model.modelName || "").toLowerCase().includes(normalizedSearch)
    );
  }, [lookalikeModels, normalizedSearch]);

  const filteredLookalikeModelDeliveries = useMemo(() => {
    return lookalikeModelDeliveries.filter((delivery: LookalikeModelDelivery) =>
      (delivery.modelName || "").toLowerCase().includes(normalizedSearch)
    );
  }, [lookalikeModelDeliveries, normalizedSearch]);

  useEffect(() => {
    setLookalikeModelsPage(1);
  }, [lookalikeModels, search]);

  useEffect(() => {
    setLookalikeModelDeliveriesPage(1);
  }, [lookalikeModelDeliveries, search]);

  const sortedLookalikeModels = [...filteredLookalikeModels].sort(
    (a: LookalikeModel, b: LookalikeModel) =>
      new Date(b.createdAt || "").getTime() -
      new Date(a.createdAt || "").getTime()
  );

  const sortedLookalikeModelDeliveries = [...filteredLookalikeModelDeliveries]
    .sort(
      (a: LookalikeModelDelivery, b: LookalikeModelDelivery) =>
        new Date(b.createdAt || "").getTime() -
        new Date(a.createdAt || "").getTime()
    );

  const totalLookalikeModelsPages = Math.max(
    1,
    Math.ceil(sortedLookalikeModels.length / PAGE_SIZE)
  );

  const paginatedLookalikeModels = sortedLookalikeModels.slice(
    (lookalikeModelsPage - 1) * PAGE_SIZE,
    lookalikeModelsPage * PAGE_SIZE
  );

  const totalLookalikeModelDeliveriesPages = Math.max(
    1,
    Math.ceil(sortedLookalikeModelDeliveries.length / PAGE_SIZE)
  );

  const paginatedLookalikeModelDeliveries =
    sortedLookalikeModelDeliveries.slice(
      (lookalikeModelDeliveriesPage - 1) * PAGE_SIZE,
      lookalikeModelDeliveriesPage * PAGE_SIZE
    );

  const handleCreateLookalikeModel = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const trimmedName = newModelName.trim();
    const trimmedDescription = newModelDescription.trim();

    if (!trimmedName) {
      toast.error("Model name is required.");
      return;
    }

    await createLookalikeModelMutation.mutateAsync({
      name: trimmedName,
      description: trimmedDescription,
      suppressSeedIds: newModelSuppressSeedIds,
    });
  };

  const openManageModelModal = (model: LookalikeModel) => {
    setSelectedModel(model);
    setActiveManageTab(MANAGE_TAB_DATA);
    setIsManageModelModalOpen(true);
  };

  const handleDownloadGain = async (model: LookalikeModel) => {
    const toastId = `gain-${model._id}`;

    try {
      toast.loading("Generating gain.csv…", { id: toastId });
      const { blob, filename } = await API.downloadModelGainCsv(
        model._id,
        model._id
      );
      triggerDownload(blob, filename || "gain.csv");
      toast.success("Download started", { id: toastId });
    } catch (e) {
      toast.error((e as Error).message || "Failed to download gain.csv", {
        id: toastId,
      });
    }
  };

  const renderModelSummary = (model: LookalikeModel | null) => {
    return (
      <div className="rounded-md border border-neutral-400 p-6">
        <div className="space-y-3 text-sm text-[#2B2B3A]">
          <div>
            <span className="font-semibold">Model Name:</span>{" "}
            {model?.modelName || "-"}
          </div>
          <div>
            <span className="font-semibold">Description:</span>{" "}
            {model?.description || "-"}
          </div>
        </div>
      </div>
    );
  };

  const renderStorageLocation = (
    model: LookalikeModel | null,
    label = "Storage Location"
  ) => {
    return (
      <div className="rounded-md border border-neutral-400 p-6">
        <div className="mb-2 text-small">{label}</div>

        <div className="flex items-center gap-2">
          <Input
            name="s3_storage_location"
            value={model?.s3StorageLocation || ""}
            disabled
            className="flex-1"
          />
          <button
            type="button"
            className="shrink-0"
            onClick={() => copyToClipboard(model?.s3StorageLocation)}
          >
            <Copy size={22} />
          </button>
        </div>
      </div>
    );
  };

  const renderUploadBox = (datasetId?: string) => {
    return (
      <div className="rounded-md border border-neutral-400 p-6">
        <div className="mb-4 text-small">One-time File Upload</div>
        <UploadBox
          loading={uploadDatasetFileMutation.isPending}
          onSelect={(file) => {
            if (!datasetId) return;

            uploadDatasetFileMutation.mutate({
              datasetId,
              file,
            });
          }}
        />
      </div>
    );
  };

  const renderSelectedModelDataTab = () => {
    if (!selectedModel) return null;

    if (isSelectedModelS3SizeLoading) {
      return <LoadingState text="Loading model details..." />;
    }

    const hasUploadedData = (selectedModelS3Size?.bytes || 0) > 0;

    return (
      <div className="flex flex-col gap-6">
        {renderModelSummary(selectedModel)}

        {hasUploadedData ? (
          <>
            <div className="rounded-md border border-neutral-400 p-6">
              <div className="flex flex-col gap-2">
                <div className="text-base font-semibold text-[#1F1F33]">
                  Data is already connected
                </div>

                <div className="text-sm leading-6 text-[#5F637A]">
                  We found source data for this model in S3. You can keep using
                  the current data, or upload more files to the same path below
                  if you want to add to it.
                </div>

                <div className="pt-2 text-sm text-[#2B2B3A]">
                  <span className="font-semibold">
                    Current uploaded size:
                  </span>{" "}
                  {selectedModelS3Size?.mb?.toFixed(2)} MB
                  <span className="text-[#7B7B94]">
                    {" "}
                    ({selectedModelS3Size?.bytes?.toLocaleString() || 0} bytes)
                  </span>
                </div>
              </div>
            </div>

            {renderStorageLocation(selectedModel, "S3 Upload Path")}
          </>
        ) : (
          <>
            <div className="rounded-md border border-neutral-400 p-6">
              <div className="text-base font-semibold text-[#1F1F33]">
                No data uploaded yet
              </div>
              <div className="mt-2 text-sm leading-6 text-[#5F637A]">
                Upload a file here, or post your data directly to the S3 path
                below.
              </div>
            </div>

            {renderStorageLocation(selectedModel, "S3 Upload Path")}
            {renderUploadBox(selectedModel._id)}
          </>
        )}

        <div className="flex justify-end">
          <Button
            type="button"
            preset="gray"
            className="border border-[#D9D9E3]"
            onClick={() => handleManageModelModalOpenChange(false)}
            disabled={uploadDatasetFileMutation.isPending}
          >
            Close
          </Button>
        </div>
      </div>
    );
  };

  const renderSelectedModelReportTab = () => {
    if (!selectedModel) return null;

    return (
      <div className="flex flex-col gap-6">
        <div className="rounded-md border border-neutral-400 p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_auto] md:items-center">
            <div className="text-sm text-[#2B2B3A]">
              <span className="font-semibold">Seed ID:</span> {selectedModel._id}
            </div>

            <div className="text-sm text-[#2B2B3A]">
              <span className="font-semibold">Model Name:</span>{" "}
              {selectedModel.modelName || "-"}
            </div>

            <div className="flex md:justify-end">
              <Button
                type="button"
                preset="gray"
                className="border border-[#D9D9E3] gap-2"
                onClick={() => handleDownloadGain(selectedModel)}
              >
                <Download size={16} />
                Gain Table
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-md border border-neutral-400 p-2">
          <ModelReportPlotGrid
            datasetId={selectedModel._id}
            seedId={selectedModel._id}
            isExpanded={activeManageTab === MANAGE_TAB_MODEL_REPORT}
          />
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            preset="gray"
            className="border border-[#D9D9E3]"
            onClick={() => handleManageModelModalOpenChange(false)}
          >
            Close
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto bg-white">
      <div className="flex items-center justify-between border-b border-[#E9E9F0] bg-white px-4 py-4">
        <div className="flex items-center gap-2">
          <h1 className="text-[28px] font-semibold text-[#1F1F33]">
            Lookalike Models
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" onClick={() => setIsCreateModalOpen(true)}>
            Create Lookalike Model
          </Button>
        </div>
      </div>

      <Modal
        title={
          createdModel ? "Upload Lookalike Model Data" : "Create Lookalike Model"
        }
        description={
          createdModel
            ? "Upload your source data or post it directly to S3."
            : "Create a new lookalike model."
        }
        open={isCreateModalOpen}
        onOpenChange={handleCreateModalOpenChange}
        wrapperClassName="max-w-5xl"
        autoFocus
      >
        {!createdModel ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={handleCreateLookalikeModel}
          >
            <div className="space-y-2">
              <label className="block text-sm font-medium text-[#23233A]">
                Name
              </label>
              <Input
                type="text"
                name="name"
                placeholder="Enter model name"
                value={newModelName}
                onChange={(event) => setNewModelName(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-[#23233A]">
                Description
              </label>
              <textarea
                name="description"
                placeholder="Enter model description"
                value={newModelDescription}
                onChange={(event) => setNewModelDescription(event.target.value)}
                rows={5}
                className="w-full rounded-xl border border-[#D9D9E3] px-4 py-3 text-sm text-[#23233A] outline-none transition focus:border-[#7C5CFC]"
              />
            </div>

            <div className="pt-1">
              <Checkbox
                name="turbo"
                checked={newModelSuppressSeedIds}
                onChange={(event) => setNewModelSuppressSeedIds(event.target.checked)}
                label="Suppress Seed Ids"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                preset="gray"
                className="border border-[#D9D9E3]"
                onClick={() => handleCreateModalOpenChange(false)}
                disabled={createLookalikeModelMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={createLookalikeModelMutation.isPending}
              >
                Create Lookalike Model
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-6">
            {renderModelSummary(createdModel)}
            {renderStorageLocation(createdModel, "S3 Upload Path")}
            {renderUploadBox(createdModel._id)}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                preset="gray"
                className="border border-[#D9D9E3]"
                onClick={() => handleCreateModalOpenChange(false)}
                disabled={uploadDatasetFileMutation.isPending}
              >
                Finish Later
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        title={selectedModel?.modelName || "Lookalike Model"}
        description="View details and manage uploaded source data."
        open={isManageModelModalOpen}
        onOpenChange={handleManageModelModalOpenChange}
        wrapperClassName="max-w-6xl"
      >
        {!selectedModel ? null : (
          <div className="flex flex-col gap-4">
            <SimpleTabs<ManageTab>
              options={manageTabOptions}
              active={activeManageTab}
              onClick={setActiveManageTab}
            />

            {activeManageTab === MANAGE_TAB_DATA && renderSelectedModelDataTab()}
            {activeManageTab === MANAGE_TAB_MODEL_REPORT &&
              renderSelectedModelReportTab()}
          </div>
        )}
      </Modal>

      <div className="px-4 py-6">
        <div className="mb-6 max-w-md">
          <Input
            type="text"
            name="search"
            placeholder="Search by model name"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <SectionCard
          title="Lookalike Models"
          headers={["Model Name", "Status", "Created", "Created By"]}
        >
          {isLookalikeModelsLoading ? (
            <LoadingState text="Loading lookalike models..." />
          ) : filteredLookalikeModels.length > 0 ? (
            <>
              {paginatedLookalikeModels.map((model: LookalikeModel) => (
                <TableRow
                  key={model._id}
                  clickable
                  onClick={() => openManageModelModal(model)}
                  columns={[
                    model.modelName || "Unnamed Model",
                    <StatusText status={model.status} />,
                    formatCreatedAt(model.createdAt),
                    model.createdBy?.email || "-",
                  ]}
                />
              ))}

              <Pagination
                page={lookalikeModelsPage}
                totalPages={totalLookalikeModelsPages}
                onPageChange={setLookalikeModelsPage}
              />
            </>
          ) : (
            <EmptyState text="No lookalike models found." />
          )}
        </SectionCard>

        <SectionCard
          title="Lookalike Audience Deliveries"
          headers={[
            "Model Name",
            "Percentile",
            "Status",
            "Created",
            "Created By",
          ]}
        >
          {isLookalikeModelDeliveriesLoading ? (
            <LoadingState text="Loading lookalike audience deliveries..." />
          ) : filteredLookalikeModelDeliveries.length > 0 ? (
            <>
              {paginatedLookalikeModelDeliveries.map(
                (delivery: LookalikeModelDelivery) => (
                  <TableRow
                    key={delivery.modelKey}
                    columns={[
                      delivery.modelName || "Unnamed Model",
                      delivery.percentile ? `${delivery.percentile}%` : "-",
                      <StatusText status={delivery.status} />,
                      formatCreatedAt(delivery.createdAt),
                      delivery.createdBy?.email || "-",
                    ]}
                  />
                )
              )}

              <Pagination
                page={lookalikeModelDeliveriesPage}
                totalPages={totalLookalikeModelDeliveriesPages}
                onPageChange={setLookalikeModelDeliveriesPage}
              />
            </>
          ) : (
            <EmptyState text="No lookalike audience deliveries found." />
          )}
        </SectionCard>
      </div>
    </div>
  );
};

export default LookalikeModelsPage;