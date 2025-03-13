import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { User } from "lucide-react";
import React, { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";

import { Badge, BadgeProps } from "@/components/Badge";
import StorageUsageBadge from "@/components/DiskUsageBadge";
import { Input } from "@/components/Input";
import Select from "@/components/Select";
import { Button } from "@/components/ShadcnButton";
import SimpleTable from "@/components/SimpleTable";
import { SimpleTabs } from "@/components/SimpleTabs";
import StyledDateFromNow from "@/components/StyledDateFromNow";
import { Textarea } from "@/components/Textarea";
import UploadBox from "@/components/UploadBox";
import { API } from "@/lib/services/api";
import { Dataset } from "@/models/Dataset";
import {
  getDatasetQueryKey,
  getDatasetsListQueryKey,
  useDatasetQuery,
} from "@/queries/dataset";

import {
  TabItem,
  TABS,
  TAB_SETTINGS,
  TAB_COLUMNS,
  TAB_HISTORY,
  TAB_PERMISSIONS,
} from "./DatasetDetailTabs.config";
import DatasetsLayout from "./DatasetsLayout";

const emptyDataset: Dataset = {
  _id: "",
  name: "",
  description: "",
  category: "",
  columns: [],
  history: [],
  storageLocation: "",
  accessKey: "",
  secretKey: "",
  createdBy: {
    email: "",
  },
  createdAt: "",
  updatedAt: "",
  roles: [],
};

const DatasetDetailPage: React.FC = () => {
  const params = useParams();
  const datasetId = params.id as string;

  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<TabItem>(TAB_SETTINGS);
  const [form, setForm] = useState<Dataset>(emptyDataset);

  const { data: dataset, isLoading, error } = useDatasetQuery(datasetId);
  // const { data: { organization: currentOrganization } = {} } =
  //   useCurrentOrganization();
  // const { data: orgAccessKey } = useQuery({
  //   queryKey: ["organization", currentOrganization?._id, "accessKeys"],
  //   queryFn: async () => {
  //     const res = await API.getOrganizationAccessKeys(
  //       currentOrganization!._id!
  //     );
  //     return res.slice(-1)[0];
  //   },
  //   enabled: !!currentOrganization?._id,
  // });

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

  // const generateNewAccessKeyMutation = useMutation({
  //   mutationFn: () => API.generateNewAccessKey(currentOrganization!._id!),
  //   mutationKey: ["organization", currentOrganization?._id, "accessKeys"],
  //   onSuccess: () => {
  //     queryClient.invalidateQueries({
  //       queryKey: ["organization", currentOrganization?._id, "accessKeys"],
  //     });
  //     toast.success("New access key generated successfully.");
  //   },
  //   onError: () => {
  //     toast.error("Failed to generate new access key, please try again.");
  //   },
  // });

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

  useEffect(() => {
    if (dataset) {
      setForm(dataset);
    }
  }, [dataset]);

  function handleSave(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    datasetMutation.mutate(form);
  }

  function handleNameChange(event: ChangeEvent<HTMLInputElement>): void {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleCategoryChange(value: string): void {
    setForm((prev) => ({ ...prev, category: value }));
  }

  function handleDescriptionChange(
    event: ChangeEvent<HTMLTextAreaElement>
  ): void {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  // function handleGenerateNewAccessKey(): void {
  //   generateNewAccessKeyMutation.mutate();
  // }

  return (
    <DatasetsLayout>
      {isLoading && <h2 className="text-h4">Loading...</h2>}
      {!isLoading && !dataset && <h2 className="text-h4">Dataset not found</h2>}
      {!isLoading && dataset && (
        <>
          <div className="flex flex-row items-center justify-start gap-4 w-full mb-4">
            <h2 className="text-h4">{`My Data > ${dataset.name}`}</h2>
            <div className="flex flex-row items-center gap-2">
              <Badge
                className="flex flex-row items-center gap-1 py-1.5"
                variant="gray"
              >
                <StyledDateFromNow value={dayjs(dataset?.createdAt).toDate()} />
              </Badge>
              <StorageUsageBadge usedBytes={dataset?.size || null} />
            </div>
          </div>
          <SimpleTabs<TabItem>
            options={TABS}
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
                      onChange={handleNameChange}
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    <span className="text-small">Category</span>
                    <Select
                      className="border border-neutral-200 !rounded-md text-sm"
                      placeholder="Select a category"
                      options={[
                        { value: "Audience Data", label: "Audience Data" },
                      ]}
                      value={
                        form.category
                          ? { label: form.category, value: form.category }
                          : null
                      }
                      onChange={({ value }: { value: string }) =>
                        handleCategoryChange(value)
                      }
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
                    variant="default"
                    // disabled={error}
                  >
                    Save
                  </Button>
                </form>
                {/* <div className="border border-neutral-400 rounded-md flex p-6 pb-2 flex-col gap-2">
                  <label className="flex flex-col gap-2">
                    <span className="text-small">Public Access Key</span>
                    <div>
                      {orgAccessKey?.publicAccessKey || "No Access Key"}
                    </div>
                  </label>
                  {error && (
                    <p className="text-red-700 text-small text-left">
                      {error.message}
                    </p>
                  )}
                  <Button
                    type="button"
                    className="self-end py-2"
                    variant="default"
                    loading={generateNewAccessKeyMutation.isPending}
                    onClick={handleGenerateNewAccessKey}
                  >
                    Generate New Key
                  </Button>
                </div> */}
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
              <div>
                <SimpleTable<Dataset["columns"][number]>
                  columns={[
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
                    },
                  ]}
                  data={[
                    {
                      name: "id",
                      type: "integer",
                      description: "Unique identifier",
                    },
                    {
                      name: "name",
                      type: "string",
                      description: "Name of the record",
                    },
                    {
                      name: "created_at",
                      type: "timestamp",
                      description: "Creation timestamp",
                    },
                    {
                      name: "status",
                      type: "string",
                      description: "Current status",
                    },
                    {
                      name: "value",
                      type: "float",
                      description: "Numeric value",
                    },
                  ]}
                />
              </div>
            )}
            {activeTab === TAB_HISTORY && (
              <SimpleTable<Dataset["history"][number]>
                columns={[
                  {
                    key: "timestamp",
                    label: "Timestamp",
                  },
                  {
                    key: "status",
                    label: "Status",
                    render: (value: unknown) => (
                      <Badge variant={value as BadgeProps["variant"]}>
                        {String(value)}
                      </Badge>
                    ),
                  },
                  {
                    key: "size",
                    label: "Size",
                  },
                  {
                    key: "dataType",
                    label: "Data Type",
                  },
                  {
                    key: "uploadTime",
                    label: "Upload Time",
                    headClassName: "whitespace-nowrap w-[150px]",
                    cellClassName: "w-[150px]",
                    sortable: true,
                    render: (value) => (
                      <StyledDateFromNow value={dayjs(`${value}`).toDate()} />
                    ),
                  },
                  {
                    key: "updatedBy.email",
                    label: "Updated By",
                    sortable: true,
                    render: (_value, email: unknown) => {
                      return (
                        <div className="flex flex-row items-center gap-2">
                          <User size={16} />
                          <div>{`${email}`}</div>
                        </div>
                      );
                    },
                  },
                ]}
                data={[
                  {
                    timestamp: "2024-01-15 10:30:45",
                    status: "submitted",
                    size: "2.5 GB",
                    dataType: "CSV",
                    uploadTime: "2024-01-15 10:25:30",
                    updatedBy: {
                      email: "john.smith@example.com",
                    },
                  },
                  {
                    timestamp: "2024-01-14 15:20:10",
                    status: "processing",
                    size: "1.8 GB",
                    dataType: "JSON",
                    uploadTime: "2024-01-14 15:15:00",
                    updatedBy: {
                      email: "alice.johnson@example.com",
                    },
                  },
                  {
                    timestamp: "2024-01-13 09:45:22",
                    status: "processed",
                    size: "3.2 GB",
                    dataType: "Parquet",
                    uploadTime: "2024-01-13 09:40:15",
                    updatedBy: {
                      email: "bob.wilson@example.com",
                    },
                  },
                  {
                    timestamp: "2024-01-12 14:22:33",
                    status: "archived",
                    size: "1.5 GB",
                    dataType: "CSV",
                    uploadTime: "2024-01-12 14:20:00",
                    updatedBy: {
                      email: "sarah.davis@example.com",
                    },
                  },
                  {
                    timestamp: "2024-01-11 11:15:40",
                    status: "deleted",
                    size: "2.1 GB",
                    dataType: "JSON",
                    uploadTime: "2024-01-11 11:10:25",
                    updatedBy: {
                      email: "mike.brown@example.com",
                    },
                  },
                ]}
              />
            )}
            {activeTab === TAB_PERMISSIONS && (
              <SimpleTable<Dataset["roles"][number]>
                columns={[
                  {
                    key: "role",
                    label: "Role",
                  },
                  { key: "name", label: "Name" },
                  {
                    key: "email",
                    label: "Email",
                    render: (_, email: unknown) => {
                      return (
                        <div className="flex flex-row items-center gap-2">
                          <User size={16} />
                          <div>{`${email}`}</div>
                        </div>
                      );
                    },
                  },
                ]}
                data={[
                  {
                    role: "admin",
                    name: "John Smith",
                    email: "john.smith@example.com",
                  },
                  {
                    role: "editor",
                    name: "Alice Johnson",
                    email: "alice.johnson@example.com",
                  },
                  {
                    role: "viewer",
                    name: "Bob Wilson",
                    email: "bob.wilson@example.com",
                  },
                ]}
              />
            )}
          </div>
        </>
      )}
    </DatasetsLayout>
  );
};

export default DatasetDetailPage;
