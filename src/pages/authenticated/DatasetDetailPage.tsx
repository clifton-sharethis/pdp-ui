import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import {
  Copy,
  Database,
  File,
  FileDigit,
  FileJson,
  Pen,
  Trash,
  User,
} from "lucide-react";
import prettyBytes from "pretty-bytes";
import React, { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { Badge, BadgeProps } from "@/components/Badge";
import { Input } from "@/components/Input";
import Select from "@/components/Select";
import SimpleDialog from "@/components/SimpleDialog";
import SimpleTable, { Column } from "@/components/SimpleTable";
import { SimpleTabs } from "@/components/SimpleTabs";
import StorageUsageBadge from "@/components/StorageUsageBadge";
import StyledDateFromNow from "@/components/StyledDateFromNow";
import { Textarea } from "@/components/Textarea";
import Button from "@/components/ui/ShadcnButton";
import UploadBox from "@/components/UploadBox";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import {
  calcDatasetHistoryItemSize,
  calcDatasetSize,
} from "@/lib/data-onboarding/calcDatasetSize";
import { API } from "@/lib/services/api";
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

import {
  TabItem,
  TABS,
  TAB_SETTINGS,
  TAB_COLUMNS,
  TAB_HISTORY,
} from "./DatasetDetailTabs.config";
import DatasetsLayout from "./DatasetsLayout";

const emptyDataset: Dataset = {
  _id: "",
  name: "",
  description: "",
  category: "",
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
      <Badge
        variant={new String(value).toLocaleLowerCase() as BadgeProps["variant"]}
      >
        {String(value)}
      </Badge>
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

const getDatasetTabSettings = (tabs: typeof TABS, dataset: Dataset) => {
  const tabsToCheck = structuredClone(tabs);
  for (const tab of tabsToCheck) {
    if (tab.value === TAB_COLUMNS && dataset?.columns.length === 0) {
      tab.disabled = true;
    }
    if (tab.value === TAB_HISTORY && dataset?.history.length === 0) {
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

const DatasetDetailPage: React.FC = () => {
  const params = useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [datasetId, setDatasetId] = useState(params.id as string);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [historyDetailOpen, setHistoryDetailOpen] = useState<number | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<TabItem>(TAB_SETTINGS);
  const [datasetColumns, setDatasetColumns] = useState<Dataset["columns"]>([]);
  const [form, setForm] = useState<Dataset>(emptyDataset);
  const [deletionRequestModalOpen, setDeletionRequestModalOpen] =
    useState(false);

  const { data: dataset, isLoading, error } = useDatasetQuery(datasetId);
  const { currentOrganization } = useUserStore();
  const isAdmin = currentOrganization?.role === ROLE_ADMIN;

  const confirm = useConfirmDialog();

  useEffect(() => {
    setDatasetId(params.id as string);
  }, [params.id]);

  useEffect(() => {
    if (dataset) {
      setForm(dataset);
      setDatasetColumns(dataset.columns);
    }
  }, [dataset]);

  useEffect(() => {
    if (!dataset) return;

    const tabs = getDatasetTabSettings(TABS, dataset);
    const activeTabState = tabs.find((tab) => tab.value === activeTab);
    if (activeTabState?.disabled) {
      setActiveTab(TABS[0].value);
    }
  }, [activeTab, dataset, form]);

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
    onError: (_err, _variables, context) => {
      toast.error("Failed to update dataset, please try again.");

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

  const header = !isLoading && dataset && (
    <>
      <div className="flex flex-row items-center justify-start gap-4 w-full overflow-x-auto scrollbar-none">
        <h2 className="text-h4 whitespace-nowrap">{`My Data > ${dataset.name}`}</h2>
        <div className="flex flex-row items-center gap-2">
          <Badge
            className="flex flex-row items-center gap-1 py-1.5 whitespace-nowrap"
            variant="gray"
          >
            <StyledDateFromNow value={dayjs(dataset?.createdAt).toDate()} />
          </Badge>
          <StorageUsageBadge usedBytes={calcDatasetSize(dataset)} />
        </div>
      </div>
    </>
  );

  return (
    <DatasetsLayout
      header={
        <DatasetDetailPageHeader
          isAdmin={isAdmin}
          handleDataSetActions={handleDataSetActions}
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
            {header}
            <SimpleTabs<TabItem>
              className="mt-2"
              options={getDatasetTabSettings(TABS, dataset)}
              active={activeTab}
              onClick={setActiveTab}
            />
            <div className="w-full overflow-auto">
              {activeTab === TAB_SETTINGS && (
                <div className="flex flex-col gap-4">
                  <form
                    className="border border-neutral-400 rounded-md flex p-6 pb-2 flex-col gap-4"
                    onSubmit={handleSave}
                  >
                    <label className="flex flex-col gap-2">
                      <span className="text-small">Dataset Name</span>
                      <Input
                        type="text"
                        placeholder="Enter dataset name..."
                        name="name"
                        value={form.name}
                        required
                        disabled={true}
                      />
                    </label>
                    <label className="flex flex-col gap-2">
                      <span className="text-small">Category</span>
                      <Select
                        className="border border-gray-300 !rounded-md text-sm"
                        placeholder="Select a category"
                        options={[
                          { value: "Audience Data", label: "Audience Data" },
                        ]}
                        value={
                          form.category
                            ? { label: form.category, value: form.category }
                            : null
                        }
                        isDisabled={true}
                      />
                    </label>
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
                          AWS S3 path and credential will be generated after
                          first time configuration. <br />
                          <span className="font-bold">
                            To ensure proper recognition and placement into the
                            designated location, please upload your file with
                            the suffix “dt=YYYYMMDD”
                          </span>
                        </span>
                      </div>
                      <Button
                        variant="outline"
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
                      <span className="text-small">One-time File Upload</span>
                      <UploadBox
                        onSelect={(file) => uploadDatasetFile.mutate(file)}
                      />
                    </label>
                  </div>
                </div>
              )}
              {activeTab === TAB_COLUMNS && (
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
              {activeTab === TAB_HISTORY && (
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
              <SimpleDialog
                open={deletionRequestModalOpen}
                onClose={() => setDeletionRequestModalOpen(false)}
                title="Delete Dataset"
                description="Dataset is currently in use. Please remove associated conversations and deliveries before deletion."
              />
              <div className="w-full overflow-auto">
                {activeTab === TAB_SETTINGS && (
                  <div className="flex flex-col gap-4">
                    <form
                      className="border border-neutral-400 rounded-md flex p-6 pb-2 flex-col gap-4"
                      onSubmit={handleSave}
                    >
                      <label className="flex flex-col gap-2">
                        <span className="text-small">Dataset Name</span>
                        <Input
                          type="text"
                          placeholder="Enter dataset name..."
                          name="name"
                          value={form.name}
                          required
                          disabled={true}
                        />
                      </label>
                      <label className="flex flex-col gap-2">
                        <span className="text-small">Category</span>
                        <Select
                          className="border border-gray-300 !rounded-md text-sm"
                          placeholder="Select a category"
                          options={[
                            { value: "Audience Data", label: "Audience Data" },
                          ]}
                          value={
                            form.category
                              ? { label: form.category, value: form.category }
                              : null
                          }
                          isDisabled={true}
                        />
                      </label>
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
                            AWS S3 path and credential will be generated after
                            first time configuration. <br />
                            <span className="font-bold">
                              To ensure proper recognition and placement into
                              the designated location, please upload your file
                              with the suffix “dt=YYYYMMDD”
                            </span>
                          </span>
                        </div>
                        <Button
                          variant="outline"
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
                        <span className="text-small">One-time File Upload</span>
                        <UploadBox
                          onSelect={(file) => uploadDatasetFile.mutate(file)}
                        />
                      </label>
                    </div>
                  </div>
                )}
                {activeTab === TAB_COLUMNS && (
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
                        <Button onClick={handleEditDescriptionsSave}>
                          Save
                        </Button>
                      </div>
                    )}
                  </div>
                )}
                {activeTab === TAB_HISTORY && (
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
                            Total Unique IDs:{" "}
                            <span className="font-semibold">
                              {row.overlapTotalUniqueIds
                                ? formatHumanReadableNumber(
                                    row.overlapTotalUniqueIds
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
                <SimpleDialog
                  open={deletionRequestModalOpen}
                  onClose={() => setDeletionRequestModalOpen(false)}
                  title="Delete Dataset"
                  description="Dataset is currently in use. Please remove associated conversations and deliveries before deletion."
                />
              </div>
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
}: {
  isAdmin: boolean;
  handleDataSetActions: () => void;
}) {
  return (
    <div className="flex flex-row items-center justify-between gap-4 w-full">
      <h2 className="text-h5 sb flex flex-row items-center gap-2">
        <Database />
        Dataset
      </h2>
      {isAdmin && (
        <div className="flex ml-auto">
          <Button
            variant="outline"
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
