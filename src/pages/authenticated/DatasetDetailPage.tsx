import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import {
  BarChart2,
  ChevronDown,
  Copy,
  Database,
  File,
  FileDigit,
  FileJson,
  Pen,
  Trash,
  User,
  Download,
} from "lucide-react";
import prettyBytes from "pretty-bytes";
import React, {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { Badge, type BadgeProps } from "@/components/Badge";
import { StatusBadge } from "@/components/StatusBadge";
import { datasetStatusToIntent } from "@/lib/statusIntentMaps";
import Checkbox from "@/components/Checkbox";
import { Input } from "@/components/Input";
import Modal from "@/components/Modal";
import { ModelReportPlotGrid } from "@/components/ModelReportPlotGrid";
import Select from "@/components/Select";
import SimpleTable, { Column } from "@/components/SimpleTable";
import { SimpleTabs } from "@/components/SimpleTabs";
import StorageUsageBadge from "@/components/StorageUsageBadge";
import StyledDateFromNow from "@/components/StyledDateFromNow";
import { Textarea } from "@/components/Textarea";
import {
  AccordionContent,
  AccordionItem,
} from "@/components/ui/Accordion";
import Button from "@/components/ui/ShadcnButton";
import UploadBox from "@/components/UploadBox";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import {
  calcDatasetHistoryItemSize,
  calcDatasetSize,
} from "@/lib/data-onboarding/calcDatasetSize";
import { API } from "@/lib/services/api";
import triggerDownload from "@/lib/utils/triggerDownload";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import { Dataset } from "@/models/Dataset";
import { ROLE_ADMIN } from "@/models/Organization";
import {
  getDatasetQueryKey,
  getDatasetsListQueryKey,
  getDatasetsQueryKey,
  getDatasetsSearchQueryKey,
  useDatasetQuery,
} from "@/queries/dataset";
import { useUserStore } from "@/stores/use-user-store";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";

import DatasetDeletionDialog from "./DatasetDeletionDialog";
import { Category, CATEGORY_OPTIONS } from "./DatasetDescriptionForm";
import {
  TabItem,
  TABS,
  VALID_TABS,
  TAB_SETTINGS,
  TAB_COLUMNS,
  TAB_HISTORY,
  TAB_MODEL_REPORT,
} from "./DatasetDetailTabs.config";
import DatasetsLayout from "./DatasetsLayout";

type ModelReportRow = {
  seedId: string;
  modelName: string;
  modelKey: string;
  actions: string;
};

const emptyDataset: Dataset = {
  _id: "",
  name: "",
  description: "",
  category: "",
  scoringDataset: undefined,
  customAttributeName: undefined, // deprecated
  customAttributeSize: undefined, // deprecated
  modelName: undefined,
  suppressSeed: true,
  turbo: false,
  columns: [],
  history: [],
  s3StorageLocation: "",
  accessKey: "",
  secretKey: "",
  createdBy: {
    email: "",
  },
  createdAt: "",
  updatedAt: "",
  roles: [],
};

const TAXONOMY_UPLOAD_FORMAT_EXAMPLE = [
  {
    taxonomy: "Taxonomy 1",
    modelName: "Predactiv > Org Name > Modeled Audiences > Sports Modeled",
    seedId: "10001",
    size: "10000000",
  },
  {
    taxonomy: "Taxonomy 1",
    modelName: "Predactiv > Org Name > Modeled Audiences > Auto Modeled",
    seedId: "10002",
    size: "10000000",
  },
  {
    taxonomy: "Taxonomy 1",
    modelName: "Predactiv > Org Name > Modeled Audiences > Health Modeled",
    seedId: "10003",
    size: "10000000",
  },
];

const datasetHistoryColumns: Column<Dataset["history"][number]>[] = [
  {
    key: "timeStamp",
    label: "Timestamp",
    headClassName: "whitespace-nowrap w-40",
    cellClassName: "w-40",
    format: (value: unknown) => {
      const date = new Date(Number(value));
      return dayjs(`${date}`).format("YYYY-MM-DD HH:mm:ss");
    },
  },
  {
    key: "status",
    label: "Status",
    render: (value: unknown) => (
      <StatusBadge intent={datasetStatusToIntent(String(value))}>
        {String(value)}
      </StatusBadge>
    ),
  },
  {
    key: "size",
    label: "Size",
    format: (value: unknown) => {
      const size = calcDatasetHistoryItemSize({
        size: value as string | number,
      });
      return prettyBytes(size);
    },
    render: (_value: unknown, formatted: string) => {
      return (
        <div className="flex flex-row items-center gap-1">
          <FileDigit size={16} />
          <div>{formatted}</div>
        </div>
      );
    },
  },
  {
    key: "dataType",
    label: "Data Type",
    format: (value: unknown) => {
      return value === "json" ? "JSON" : `${value}`;
    },
    render: (value: unknown, formatted: string) => {
      return (
        <div className="flex flex-row items-center gap-1">
          {value === "json" ? <FileJson size={16} /> : <File size={16} />}
          <div>{formatted}</div>
        </div>
      );
    },
  },
  {
    key: "uploadTime",
    label: "Upload Time",
    headClassName: "whitespace-nowrap w-[150px]",
    cellClassName: "w-[150px]",
    sortable: true,
    format: (value: unknown) => {
      const date = new Date(Number(value) * 1000);
      return dayjs(`${date}`).format("YYYY-MM-DD");
    },
  },
  {
    key: "updatedBy",
    label: "Updated By",
    sortable: true,
    render: (email: unknown) => {
      return (
        <div className="flex flex-row items-center gap-2">
          <User size={16} />
          <div>{`${email}`}</div>
        </div>
      );
    },
  },
];

const getDatasetTabSettings = (
  tabs: typeof TABS,
  dataset: Dataset,
  hasModelReports: boolean
) => {
  let tabsToCheck = structuredClone(tabs);
  
  // 1. Remove TAB_MODEL_REPORT if category is not allowed
  const allowedCategories = ['Single Seed Data', 'Multi Seed Data'];
  if (dataset?.category && !allowedCategories.includes(dataset.category)) {
    tabsToCheck = tabsToCheck.filter(tab => tab.value !== TAB_MODEL_REPORT);
  }

  for (const tab of tabsToCheck) {
    if (tab.value === TAB_COLUMNS && dataset?.columns.length === 0) {
      tab.disabled = true;
    }
    if (tab.value === TAB_HISTORY && dataset?.history.length === 0) {
      tab.disabled = true;
    }
    if (tab.value === TAB_MODEL_REPORT && !hasModelReports) {
      tab.disabled = true;
    }
  }
  return tabsToCheck;
};

const copyToClipboard = (text: string) => {
  navigator.clipboard.writeText(text).then(
    () => toast.success("Successfully copied s3 storage location."),
    () => toast.error("Error while copying s3 storage location.")
  );
};

const TaxonomyTable = ({ data }: { data: Dataset["taxonomyData"] }) => {
  if (!data) return null;
  const columns: Column<NonNullable<Dataset["taxonomyData"]>[number]>[] = [
    { key: "taxonomy", label: "taxonomy" },
    { key: "modelName", label: "model_name", headClassName: "col-span-3" },
    { key: "seedId", label: "seed_id" },
    { key: "size", label: "size" },
  ];
  return <SimpleTable columns={columns} data={data} />;
};

const DatasetDetailPage: React.FC = () => {
  // MARK: resources
  const params = useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const confirm = useConfirmDialog();

  // MARK: stores
  const { currentOrganization } = useUserStore();
  const isAdmin = currentOrganization?.role === ROLE_ADMIN;

  // MARK: state
  const [datasetId, setDatasetId] = useState(params.id as string);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [historyDetailOpen, setHistoryDetailOpen] = useState<number | null>(
    null
  );
  const effectiveTab: TabItem = VALID_TABS.includes(params.tab as TabItem)
    ? (params.tab as TabItem)
    : TAB_SETTINGS;
  const tabHref = (next: TabItem) =>
    next === TAB_SETTINGS
      ? `/datasets/${datasetId}`
      : `/datasets/${datasetId}/${next}`;
  const [datasetColumns, setDatasetColumns] = useState<Dataset["columns"]>([]);
  const [form, setForm] = useState<Dataset>(emptyDataset);
  const [taxonomyDataModalOpen, setTaxonomyDataModalOpen] = useState(false);
  const [taxonomyExampleModalOpen, setTaxonomyExampleModalOpen] =
    useState(false);
  const [deletionRequestModalOpen, setDeletionRequestModalOpen] =
    useState(false);
  const [modelNameError, setModelNameError] = useState(false);
  const [expandedSeedId, setExpandedSeedId] = useState<string | undefined>(
    undefined
  );

  // MARK: queries
  const { data: dataset, isLoading, error } = useDatasetQuery(datasetId);

  // MARK: hooks
  const featureFlags = useOrganizationFeatureFlags();

  // MARK: memos
  const modelReportRows: ModelReportRow[] = useMemo(() => {
    const record = dataset?.seedData || [];
    const model_report_generated_seed_ids = dataset?.metadata?.modelReportsGenerated || {};
    if (!dataset) return [];
    return (record as NonNullable<Dataset["seedData"]>)
      .filter((seedData) => seedData.datasetId === dataset._id)
      .filter((seedData) => model_report_generated_seed_ids[seedData.seedId])
      .map((seedData) => ({
        seedId: seedData.seedId,
        modelName: seedData.name,
        modelKey: seedData.key,
        actions: "",
      }));
  }, [dataset]);

  const hasModelReports = useMemo(() => {
    const seedIds = dataset?.metadata?.modelReportsGenerated ?? {};
    return Object.values(seedIds).includes(true);
  }, [dataset]);

  // MARK: mutations
  const datasetMutation = useMutation({
    mutationFn: (newDataset: Dataset) =>
      API.updateDataset(datasetId, newDataset),
    mutationKey: getDatasetQueryKey(datasetId),
    onMutate: (newDataset: Dataset) => {
      const datasetQueryKey = getDatasetQueryKey(datasetId);
      const previousDataset =
        queryClient.getQueryData<Dataset>(datasetQueryKey);
      queryClient.setQueryData(datasetQueryKey, newDataset);

      //also update the list of datasets
      const datasetsListQueryKey = getDatasetsListQueryKey();
      const datasetsListQuery = queryClient.getQueryData<{ items: Dataset[] }>(
        datasetsListQueryKey
      );
      queryClient.setQueryData(datasetsListQueryKey, {
        ...datasetsListQuery,
        items: datasetsListQuery?.items.map((dataset) =>
          dataset._id === datasetId ? newDataset : dataset
        ),
      });

      return { previousDataset, newDataset };
    },
    onSuccess: () => {
      toast.success("Dataset updated successfully.");
    },
    onError: (err, _variables, context) => {
      toast.error((err as Error).message || "Failed to update dataset, please try again.");

      if (form.category === Category.SINGLE_SEED_DATA && !form.modelName) {
        setModelNameError(true);
      }

      if (context) {
        queryClient.setQueryData(
          getDatasetQueryKey(datasetId),
          context.previousDataset
        );
      } else {
        queryClient.invalidateQueries({
          queryKey: getDatasetQueryKey(datasetId),
        });
      }
    },
  });

  const deleteDatasetMutation = useMutation({
    mutationFn: (datasetId: string) => API.deleteDataset(datasetId),
    onError: () => {
      toast.error("Failed to delete dataset, please try again.");
    },
    onSuccess: () => {
      toast.success("Dataset deleted successfully");
      queryClient.invalidateQueries({
        queryKey: getDatasetsQueryKey(),
      });
      queryClient.invalidateQueries({
        queryKey: getDatasetsSearchQueryKey(),
      });
      navigate("/datasets");
    },
  });

  const uploadDatasetFile = useMutation({
    mutationFn: (file: File) => API.uploadDatasetFile(datasetId, file),
    mutationKey: ["datasets", datasetId, "file"],
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["dataset", datasetId],
      });
      toast.success("File uploaded successfully.");
    },
    onError: () => {
      toast.error("Failed to upload file, please try again.");
    },
  });

  const uploadTaxonomyDatasetFile = useMutation({
    mutationFn: async (file: File) => {
      const csv = await file.text();
      return API.uploadDatasetTaxonomyCsv(datasetId, csv);
    },
    mutationKey: ["datasets", datasetId, "taxonomy.csv"],
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["dataset", datasetId],
      });
      toast.success("Taxonomy uploaded successfully.");
    },
    onError: (e) => {
      toast.error((e as Error).message || "Failed to upload taxonomy CSV.");
    },
  });

  const updateDataSetColumns = useMutation({
    mutationFn: (columns: Dataset["columns"]) =>
      API.updateDatasetColumns(datasetId, columns),
    mutationKey: getDatasetQueryKey(datasetId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["dataset", datasetId],
      });
      toast.success("Column descriptions updated successfully.");
    },
    onError: () => {
      toast.error("Error while updating columns descriptions");
    },
  });

  // MARK: effects
  useEffect(function syncDatasetIdFromParams() {
    setDatasetId(params.id as string);
  }, [params.id]);

  useEffect(function syncFormFromDataset() {
    if (dataset) {
      setForm(dataset);
      setDatasetColumns(dataset.columns);
    }
  }, [dataset]);

  useEffect(function redirectInvalidOrDisabledTab() {
    if (!dataset) return;

    const invalid =
      params.tab !== undefined && !VALID_TABS.includes(params.tab as TabItem);
    const tabs = getDatasetTabSettings(TABS, dataset, hasModelReports);
    const available = tabs.find(
      (tab) => tab.value === effectiveTab && !tab.disabled
    );
    if (invalid || !available) {
      navigate(`/datasets/${datasetId}`, { replace: true });
    }
  }, [params.tab, effectiveTab, dataset, hasModelReports, datasetId, navigate]);

  useEffect(function resetExpandedSeedOnTabChange() {
    if (effectiveTab !== TAB_MODEL_REPORT) {
      setExpandedSeedId(undefined);
    }
  }, [effectiveTab]);

  // MARK: handlers
  const isSourcePartnerAvailable = () => {
    return !!dataset?.sourcePartner;
  };

  function handleSave(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    datasetMutation.mutate(form);
  }

  function handleDescriptionChange(
    event: ChangeEvent<HTMLTextAreaElement>
  ): void {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>): void {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleSelectChange(field: keyof Dataset, value: string | null) {
    setForm((prev) => ({ ...prev, [field]: value || undefined }));
  }

  function handleCheckboxChange(event: ChangeEvent<HTMLInputElement>): void {
    const { name, checked } = event.target;
    setForm((prev) => ({ ...prev, [name]: checked }));
  }

  function handleColumnDescriptionChange(
    event: ChangeEvent<HTMLInputElement>
  ): void {
    const { name, value } = event.target;
    const newColumns = datasetColumns.map((column) => {
      if (column.name === name) {
        return { ...column, description: value };
      }
      return column;
    });
    setDatasetColumns(newColumns);
  }

  function handleEditDescriptions(): void {
    setIsEditingDescription((prev) => !prev);
  }

  async function handleEditDescriptionsSave() {
    await updateDataSetColumns.mutate(datasetColumns);
    setIsEditingDescription(false);
  }

  function handleEditDescriptionsCancel(): void {
    setDatasetColumns(dataset?.columns || []);
    setIsEditingDescription(false);
  }

  const handleDataSetActions = async () => {
    try {
      if (!dataset) return;
      const datasetDeletionRequest = await API.datasetDeletionRequest(
        dataset._id
      );

      if (!datasetDeletionRequest.deletable) {
        setDeletionRequestModalOpen(true);
      } else {
        confirm({
          title: "Delete Dataset",
          description: `You are about to delete the dataset "${dataset.name}".
    This action is irreversible and will permanently remove the dataset from your account.
    Are you sure you want to proceed?`,
          onConfirm: async () => {
            await deleteDatasetMutation.mutateAsync(dataset._id);
          },
        });
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (e) {
      toast.error("Failed to delete dataset, please try again.");
    }
  };

  const datasetColumnsPropertyColumns = [
    {
      key: "name",
      label: "Name",
    },
    {
      key: "type",
      label: "Type",
    },
    {
      key: "description",
      label: "Description",
      render: (
        value: string,
        _formattedValue: string,
        column: Dataset["columns"][number]
      ) => {
        if (!isEditingDescription) {
          return value;
        }
        return (
          <Input
            type="text"
            placeholder="Enter description..."
            name={column.name}
            value={value}
            onChange={handleColumnDescriptionChange}
          />
        );
      },
    },
  ];

  async function handleDownloadGain(seedId: string) {
    if (!dataset) return;
    const toastId = `gain-${seedId}`;
    try {
      toast.loading("Generating gain.csv…", { id: toastId });
      const { blob, filename } = await API.downloadModelGainCsv(
        dataset._id,
        seedId
      );
      triggerDownload(blob, filename || "gain.csv");
      toast.success("Download started", { id: toastId });
    } catch (e) {
      toast.error((e as Error).message || "Failed to download gain.csv", {
        id: toastId,
      });
    }
  }

  // MARK: render

  return (
    <DatasetsLayout
      header={
        <DatasetDetailPageHeader
          isAdmin={isAdmin}
          handleDataSetActions={handleDataSetActions}
          dataset={dataset}
        />
      }
    >
      <div className="m-4">
        {isLoading && <h2 className="text-h4">Loading...</h2>}
        {!isLoading && !dataset && (
          <h2 className="text-h4">Dataset not found</h2>
        )}
        {!isLoading && dataset && (
          <>
            <SimpleTabs<TabItem>
              className="mt-2"
              options={getDatasetTabSettings(TABS, dataset, hasModelReports)}
              active={effectiveTab}
              onClick={(next) => navigate(tabHref(next))}
            />
            <div className="w-full overflow-auto">
              {effectiveTab === TAB_SETTINGS && (
                <div className="flex flex-col gap-4">
                  <form
                    className="border border-neutral-400 rounded-md flex p-6 pb-2 flex-col gap-4"
                    onSubmit={handleSave}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <label className="flex flex-col gap-2 md:col-span-2">
                        <span className="text-small">Dataset Name <span className="text-red-500">*</span></span>
                        <Input
                          type="text"
                          placeholder="Enter dataset name..."
                          name="name"
                          value={form.name}
                          required
                          disabled={true}
                        />
                      </label>
                      <label className="flex flex-col gap-2 md:col-span-1">
                        <span className="text-small">Category <span className="text-red-500">*</span></span>
                        <Select
                          className="border border-gray-300 !rounded-md text-sm"
                          placeholder="Select a category"
                          options={CATEGORY_OPTIONS}
                          value={
                            form.category
                              ? { label: form.category, value: form.category }
                              : null
                          }
                          isDisabled={true}
                        />
                      </label>
                    </div>
                    {isSourcePartnerAvailable() && (
                      <div className="flex flex-col">
                        <label className="flex flex-col gap-2 mb-2">
                          <span className="text-small">Source Partner</span>
                          {/* view only */}
                        </label>
                        <div className="px-3 py-2 rounded-md border border-gray-300 opacity text-gray-500 cursor-not-allowed opacity-90 text-sm w-[66%]">
                          {dataset.sourcePartner}
                        </div>
                      </div>
                    )}
                    {[
                      Category.MULTIPLE_SEED_DATA,
                      Category.SINGLE_SEED_DATA,
                    ].includes(form.category as Category) &&
                      !isSourcePartnerAvailable() && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <label className="flex flex-col gap-2">
                            <span className="text-small">Scoring Dataset</span>
                            {/* view only */}
                            <Select
                              className="border border-gray-300 !rounded-md text-sm"
                              placeholder="Select a dataset"
                              options={[
                                { value: "Predactiv", label: "Predactiv" },
                              ]}
                              value={{ value: "Predactiv", label: "Predactiv" }}
                              isDisabled={true}
                              onChange={({ value }: { value: string }) =>
                                handleSelectChange("scoringDataset", value)
                              }
                            />
                          </label>
                          {form.category === Category.SINGLE_SEED_DATA && (
                            <>
                              <label className="flex flex-col gap-2">
                                <span className="text-small">Model Name <span className="text-red-500">*</span></span>
                                <Input
                                  type="text"
                                  placeholder="Enter model name..."
                                  name="modelName"
                                  value={form.modelName || ""}
                                  onChange={(e) => {
                                    handleInputChange(e);
                                    if (modelNameError) setModelNameError(false);
                                  }}
                                  className={modelNameError ? "!border-2 !border-red-500" : ""}
                                />
                              </label>
                            </>
                          )}
                          {featureFlags.dataset_turbo_mode === true && (
                            <div className="flex flex-col gap-2 justify-center">
                              <Checkbox
                                name="turbo"
                                checked={!!form.turbo}
                                onChange={handleCheckboxChange}
                                label="Turbo Processing Mode"
                              />
                            </div>
                          )}
                          <div className="flex flex-col gap-2 justify-center">
                            <Checkbox
                              name="suppressSeed"
                              checked={!!form.suppressSeed}
                              onChange={handleCheckboxChange}
                              label="Suppress Seed IDs in Modeled Audiences"
                            />
                          </div>
                        </div>
                      )}

                    <label className="flex flex-col gap-2">
                      <span className="text-small">Description</span>
                      <Textarea
                        placeholder="Enter a description..."
                        name="description"
                        value={form.description}
                        rows={4}
                        onChange={handleDescriptionChange}
                      />
                    </label>
                    {error && (
                      <p className="text-red-700 text-small text-left">
                        {error.message}
                      </p>
                    )}
                    <Button
                      type="submit"
                      className="self-end py-2"
                      // disabled={error}
                    >
                      Save
                    </Button>
                  </form>
                  {!isSourcePartnerAvailable() && (
                    <>
                      {form.category === Category.MULTIPLE_SEED_DATA && (
                        <div className="border border-neutral-400 rounded-md flex p-6 flex-col gap-4">
                          <div className="flex flex-col gap-2">
                            <div className="flex justify-between">
                              <div className="flex flex-col gap-2">
                                <span className="text-small">
                                  Metadata File Upload
                                </span>
                                <span className="text-small text-gray-500">
                                  Metadata file should contain the model names
                                  and sizes
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  disabled={!dataset?.taxonomyData?.length}
                                  title={
                                    !dataset?.taxonomyData?.length
                                      ? "No Data Uploaded"
                                      : undefined
                                  }
                                  onClick={() => {
                                    setTaxonomyDataModalOpen(true);
                                  }}
                                >
                                  Preview
                                </Button>
                                <Button
                                  variant="outline"
                                  onClick={() =>
                                    setTaxonomyExampleModalOpen(true)
                                  }
                                >
                                  Example
                                </Button>
                              </div>
                            </div>
                          </div>
                          <UploadBox
                            supportedExtensions={["csv"]}
                            loading={uploadTaxonomyDatasetFile.isPending}
                            onSelect={(file) =>
                              uploadTaxonomyDatasetFile.mutate(file)
                            }
                          />
                        </div>
                      )}
                      <div className="border border-neutral-400 rounded-md flex p-6 flex-col gap-4">
                        <label className="flex flex-col gap-2">
                          <span className="text-small">Storage Location</span>
                          <div className="flex items-center gap-2">
                            <Input
                              name="description"
                              value={dataset.s3StorageLocation || ""}
                              disabled={true}
                              className="flex-1"
                            />
                            <Copy
                              className="cursor-pointer"
                              onClick={() => {
                                copyToClipboard(dataset.s3StorageLocation);
                              }}
                            />{" "}
                          </div>
                          <div>
                            <span className="text-sm text-gray-500">
                              Please upload your file to the S3 path above. If
                              you file is named “my_ids.csv” and you’ re
                              uploading on May 8, 2025, the full path would be:{" "}
                              <code className="font-bold">
                                s3://predactiv-data-in/predactiv-data-platform/[Org
                                Name]-[Org ID]/[Dataset Name]-[Dataset
                                ID]/dt=20250508/my_ids.csv
                              </code>
                              .
                            </span>
                          </div>
                          <Button
                            className="self-end py-2 bg-mint text-white hover:bg-mint-50"
                            onClick={() => navigate(`/organization`)}
                          >
                            {" "}
                            Manage Keys
                          </Button>
                        </label>
                      </div>
                      <div className="border border-neutral-400 rounded-md flex p-6 flex-col gap-4">
                        <label className="flex flex-col gap-2">
                          <span className="text-small">
                            One-time File Upload
                          </span>
                          <UploadBox
                            loading={uploadDatasetFile.isPending}
                            onSelect={(file) => uploadDatasetFile.mutate(file)}
                          />
                        </label>
                      </div>
                    </>
                  )}
                </div>
              )}
              {effectiveTab === TAB_COLUMNS && (
                <div className="flex flex-col gap-4">
                  <div className="flex justify-end">
                    <Button
                      className="py-2"
                      disabled={isEditingDescription}
                      onClick={handleEditDescriptions}
                    >
                      <Pen size={16} className="mr-[5px]" />
                      Edit Descriptions
                    </Button>
                  </div>
                  <SimpleTable<Dataset["columns"][number]>
                    columns={datasetColumnsPropertyColumns}
                    data={datasetColumns || []}
                  />
                  {isEditingDescription && (
                    <div className="flex justify-end py-4 gap-2">
                      <Button
                        variant="outline"
                        onClick={handleEditDescriptionsCancel}
                      >
                        Cancel
                      </Button>
                      <Button onClick={handleEditDescriptionsSave}>Save</Button>
                    </div>
                  )}
                </div>
              )}
              {effectiveTab === TAB_HISTORY && (
                <SimpleTable<Dataset["history"][number]>
                  columns={datasetHistoryColumns}
                  data={dataset?.history || []}
                  rowDetailsConfig={{
                    render: (row) => (
                      <div className="flex flex-row gap-6">
                        <div>
                          Identifier:{" "}
                          <span className="font-semibold">
                            {row.overlapIdentifier || "NA"}
                          </span>
                        </div>
                        <div>
                          Total Records Received:{" "}
                          <span className="font-semibold">
                            {row.overlapRecordsReceived
                              ? formatHumanReadableNumber(
                                  row.overlapRecordsReceived
                                )
                              : "NA"}
                          </span>
                        </div>
                        <div>
                          Matched:{" "}
                          <span className="font-semibold">
                            {row.overlapMatchRate
                              ? (row.overlapMatchRate * 100).toFixed(2)
                              : "NA"}{" "}
                            %
                          </span>
                        </div>{" "}
                        <div>
                          Total Unique IDs:{" "}
                          <span className="font-semibold">
                            {row.overlapTotalUniqueIds
                              ? formatHumanReadableNumber(
                                  row.overlapTotalUniqueIds
                                )
                              : "NA"}
                          </span>
                        </div>
                      </div>
                    ),
                  }}
                  rowDetailsDisabled={dataset?.history?.map((item, index) =>
                    item.status !== "processed" ? index : null
                  )}
                  rowDetailsOpen={historyDetailOpen}
                  onRowDetailsOpenChange={setHistoryDetailOpen}
                />
              )}
              {effectiveTab === TAB_MODEL_REPORT && (
                <div className="m-4 mb-auto px-0.5 py-0.5 border rounded-lg w-[calc(100%-2rem)] min-w-fit">
                  <table className="w-full caption-bottom text-sm">
                    <thead className="[&_tr]:border-b">
                      <tr className="border-b transition-colors hover:!bg-inherit">
                        <th className="h-12 px-4 text-left align-middle font-semibold text-muted-foreground whitespace-nowrap">
                          Seed ID
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-semibold text-muted-foreground whitespace-nowrap">
                          Model Name
                        </th>
                        <th className="h-12 px-4 text-left align-middle font-semibold text-muted-foreground whitespace-nowrap">
                          Model Report
                        </th>
                      </tr>
                    </thead>
                  </table>
                  <AccordionPrimitive.Root
                    type="single"
                    collapsible
                    value={expandedSeedId}
                    onValueChange={(val) =>
                      setExpandedSeedId(val || undefined)
                    }
                  >
                    {modelReportRows.map((row) => (
                      <AccordionItem
                        key={row.seedId}
                        value={row.seedId}
                        className="border-b last:border-0"
                      >
                        <div className="grid grid-cols-[1fr_2fr_auto] gap-4 items-center p-4 transition-colors hover:bg-muted/50">
                          <span className="text-sm">{row.seedId}</span>
                          <span className="text-sm">{row.modelName}</span>
                          <div className="flex flex-row items-center gap-4">
                            <Button
                              variant="ghost"
                              className="h-7 px-2 py-1 text-sm"
                              onClick={() => handleDownloadGain(row.seedId)}
                              disabled={
                                !dataset?.metadata?.modelReportsGenerated?.[
                                  row.seedId
                                ]
                              }
                            >
                              <Download size={14} className="mr-1" /> Gain
                              Table
                            </Button>
                            <AccordionPrimitive.Trigger asChild>
                              <Button
                                variant="ghost"
                                className="h-7 px-2 py-1 text-sm"
                                disabled={
                                  !dataset?.metadata
                                    ?.modelReportsGenerated?.[row.seedId]
                                }
                              >
                                <BarChart2 size={14} className="mr-1" />{" "}
                                Plots
                                <ChevronDown
                                  size={14}
                                  className="ml-1 transition-transform duration-200 [[data-state=open]>&]:rotate-180"
                                />
                              </Button>
                            </AccordionPrimitive.Trigger>
                          </div>
                        </div>
                        <AccordionContent className="px-0">
                          <ModelReportPlotGrid
                            datasetId={datasetId}
                            seedId={row.seedId}
                            isExpanded={expandedSeedId === row.seedId}
                          />
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </AccordionPrimitive.Root>
                </div>
              )}
              {dataset && (
                <DatasetDeletionDialog
                  open={deletionRequestModalOpen}
                  onOpenChange={setDeletionRequestModalOpen}
                  datasetId={dataset._id}
                  datasetName={dataset.name}
                />
              )}
              {taxonomyDataModalOpen && (
                <Modal
                  open={taxonomyDataModalOpen}
                  onOpenChange={setTaxonomyDataModalOpen}
                  title="Uploaded Metadata"
                  description="This is your last uploaded metadata, new uploads will overwrite this data."
                >
                  <div className="flex flex-col gap-2">
                    <TaxonomyTable data={dataset?.taxonomyData || []} />
                  </div>
                </Modal>
              )}
              {taxonomyExampleModalOpen && (
                <Modal
                  open={taxonomyExampleModalOpen}
                  onOpenChange={setTaxonomyExampleModalOpen}
                  title="Format Example"
                  description="Example of the expected taxonomy metadata format."
                >
                  <div className="flex flex-col gap-2">
                    <TaxonomyTable data={TAXONOMY_UPLOAD_FORMAT_EXAMPLE} />
                  </div>
                </Modal>
              )}
            </div>
          </>
        )}
      </div>
    </DatasetsLayout>
  );
};

function DatasetDetailPageHeader({
  isAdmin,
  handleDataSetActions,
  dataset,
}: {
  isAdmin: boolean;
  handleDataSetActions: () => void;
  dataset?: Dataset;
}) {
  const status = dataset?.history?.[0]?.status ?? "";

  return (
    <div className="flex flex-row items-center justify-between gap-4 w-full">
      <div className="flex flex-row items-center gap-2 overflow-x-auto scrollbar-none">
        <h2 className="text-h5 sb flex flex-row items-center gap-2 whitespace-nowrap">
          <Database className="shrink-0" />
          {dataset ? `My Data > ${dataset.name}` : "Dataset"}
        </h2>
        {dataset && (
          <div className="flex flex-row items-center gap-2">
            {status && (
              <Badge
                variant={
                  status.toLowerCase() as BadgeProps["variant"]
                }
              >
                {status}
              </Badge>
            )}
            <Badge
              className="flex flex-row items-center gap-1 py-1.5 whitespace-nowrap"
              variant="gray"
            >
              <StyledDateFromNow
                value={dayjs(dataset.createdAt).toDate()}
              />
            </Badge>
            <StorageUsageBadge usedBytes={calcDatasetSize(dataset)} />
          </div>
        )}
      </div>
      {isAdmin && (
        <div className="flex ml-auto">
          <Button
            className="self-end py-2 bg-error gap-2 text-white hover:bg-error-50"
            onClick={handleDataSetActions}
            disabled={false}
          >
            <Trash size={20} className="flex-0" />
            Delete
          </Button>
        </div>
      )}
    </div>
  );
}

export default DatasetDetailPage;
