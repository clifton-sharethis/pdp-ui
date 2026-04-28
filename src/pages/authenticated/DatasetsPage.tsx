import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Database, FileDigit, Plus, Trash, User } from "lucide-react";
import prettyBytes from "pretty-bytes";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { Input } from "@/components/Input";
import Select from "@/components/Select";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, {
  type Column,
  type SortBy,
} from "@/components/SimpleTable";
import { StatusBadge } from "@/components/StatusBadge";
import StorageUsageBadge from "@/components/StorageUsageBadge";
import Button from "@/components/ui/ShadcnButton";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { calcDatasetSize } from "@/lib/data-onboarding/calcDatasetSize";
import { API } from "@/lib/services/api";
import { datasetStatusToIntent } from "@/lib/statusIntentMaps";
import { Dataset } from "@/models/Dataset";
import { ROLE_ADMIN } from "@/models/Organization";
import {
  getDatasetsQueryKey,
  getDatasetsSearchQueryKey,
  useDatasetsSearchQuery,
} from "@/queries/dataset";
import { useUserStore } from "@/stores/use-user-store";

import DatasetDeletionDialog from "./DatasetDeletionDialog";
import DatasetsLayout from "./DatasetsLayout";
import NewDatasetModal from "./NewDatasetModal";

export enum Category {
  AUDIENCE_DATA = "Audience Data",
  MULTIPLE_SEED_DATA = "Multi Seed Data",
  SINGLE_SEED_DATA = "Single Seed Data",
}

export const CATEGORY_OPTIONS = [
  { value: Category.AUDIENCE_DATA, label: "Audience Data" },
  { value: Category.MULTIPLE_SEED_DATA, label: "Multi Seed Data" },
  { value: Category.SINGLE_SEED_DATA, label: "Single Seed Data" },
];

export const ROWS_PER_PAGE = 10;

const columns: Column<Dataset>[] = [
  {
    key: "name",
    label: "Name",
    sortable: true,
    headClassName: "w-full",
    cellClassName: "w-full",
  },
  {
    id: "status",
    key: "history",
    label: "Status",
    sortable: true,
    format: (value: unknown) => {
      const history = value as Dataset["history"];
      return history[0] ? history[0]["status"] : "";
    },
    render: (_value: unknown, formatted: string) => (
      <StatusBadge intent={datasetStatusToIntent(String(formatted))}>
        {String(formatted)}
      </StatusBadge>
    ),
  },
  {
    id: "size",
    key: "history",
    label: "Size",
    sortable: true,
    format: (value: unknown) => {
      const history = value as Dataset["history"];
      const size = calcDatasetSize({ history });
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
    key: "category",
    label: "Category",
    sortable: true,
  },
  {
    key: "createdBy.email",
    label: "Created By",
    sortable: true,
    render: (_, email: unknown) => {
      return (
        <div className="flex flex-row items-center gap-2">
          <User size={16} />
          <div>{`${email}`}</div>
        </div>
      );
    },
  },
  {
    label: "Created At",
    key: "createdAt",
    headClassName: "whitespace-nowrap w-[150px]",
    cellClassName: "w-[150px]",
    sortable: true,
    format: (value) => {
      return dayjs(`${value}`).format("YYYY-MM-DD");
    },
  },
  {
    label: "Updated At",
    key: "updatedAt",
    headClassName: "whitespace-nowrap w-[150px]",
    cellClassName: "w-[150px]",
    sortable: true,
    format: (value) => {
      return dayjs(`${value}`).format("YYYY-MM-DD");
    },
  },
];

export function DatasetsPage({
  initialCreateOpen = false,
}: {
  initialCreateOpen?: boolean;
}) {
  const {
    query: datasetsQuery,
    sortBy,
    setSortBy,
    page,
    setPage,
    setSearch,
    filters,
    setFilters,
  } = useDatasetsSearchQuery();

  const [deletionRequestModalOpen, setDeletionRequestModalOpen] =
    useState(false);
  const [datasetToDelete, setDatasetToDelete] = useState<Dataset | null>(null);
  const [newDatasetOpen, setNewDatasetOpen] = useState(initialCreateOpen);

  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { currentOrganization } = useUserStore();
  const confirm = useConfirmDialog();

  const datasetsCreatedByOptionsQuery = useQuery({
    queryKey: ["datasets", "createdByOptions", currentOrganization],
    queryFn: () => API.getDatasetsCreatedByOptions(),
  });

  const isAdmin = currentOrganization?.role === ROLE_ADMIN;

  const totalPages = datasetsQuery.data?.numPages || 1;

  function handleSortByChange(sortBy: SortBy) {
    setSortBy(sortBy);
  }

  function handlePageChange(page: number) {
    setPage(page);
  }

  const dataSetActions = isAdmin
    ? [
        {
          id: "mark-for-deletion",
          icon: <Trash />,
          tooltip: "Delete Dataset",
        },
      ]
    : undefined;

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

  const handleDataSetActions = async (actionId: string, dataSet: Dataset) => {
    if (actionId === "mark-for-deletion") {
      try {
        const datasetDeletionRequest = await API.datasetDeletionRequest(
          dataSet._id
        );

        if (!datasetDeletionRequest.deletable) {
          setDatasetToDelete(dataSet);
          setDeletionRequestModalOpen(true);
        } else {
          confirm({
            title: "Delete Dataset",
            description: `You are about to delete the dataset "${dataSet.name}".
    This action is irreversible and will permanently remove the dataset from your account.
    Are you sure you want to proceed?`,
            onConfirm: async () => {
              await deleteDatasetMutation.mutateAsync(dataSet._id);
            },
          });
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (e) {
        toast.error("Failed to delete dataset, please try again.");
      }
    }
  };

  const usedSize = useMemo(
    () =>
      datasetsQuery.data?.items?.reduce(
        (acc, item) => acc + calcDatasetSize(item),
        0
      ),
    [datasetsQuery.data?.items]
  );

  const onFilterChange = (value: string, field: string) => {
    if (value) {
      setFilters((filters) => ({
        ...filters,
        [field]: value,
      }));
    } else {
      setFilters((filters) => {
        const newFilters = { ...filters };
        delete newFilters[field];
        return newFilters;
      });
    }
  };

  return (
    <DatasetsLayout
      header={
        <DataPageHeader
          setSearch={setSearch}
          onFilterChange={onFilterChange}
          filters={filters}
          createdByOptions={datasetsCreatedByOptionsQuery?.data || []}
        />
      }
      footer={
        totalPages > 1 && (
          <SimplePagination
            totalPages={totalPages}
            currentPage={page}
            onPageChange={handlePageChange}
          />
        )
      }
    >
      <div className="flex flex-row items-center justify-start gap-4 w-full sticky left-0 p-4 pb-0 bg-white z-20">
        <h2 className="text-h4">My Data</h2>
        <div className="flex flex-row items-center gap-2">
          <StorageUsageBadge
            usedBytes={usedSize ?? 0}
            totalBytes={Math.pow(1000, 4)}
          />
        </div>
        <Button
          variant="default"
          size="sm"
          className="ml-auto"
          onClick={() => navigate("/datasets/new")}
        >
          <Plus size={12} />
          New Dataset
        </Button>
      </div>

      <SimpleTable<Dataset>
        headerClassName="sticky top-[54px] z-10"
        loading={datasetsQuery.isLoading}
        loadingSkeletonCount={ROWS_PER_PAGE}
        error={
          datasetsQuery.isError
            ? "An error occurred while fetching datasets"
            : undefined
        }
        data={datasetsQuery.data?.items}
        sortedBy={sortBy}
        columns={columns}
        onSortedByChange={handleSortByChange}
        onRowClick={(row) => {
          navigate(`/datasets/${row._id}`);
        }}
        actions={dataSetActions}
        onActionTrigger={handleDataSetActions}
      />
      {datasetToDelete && (
        <DatasetDeletionDialog
          open={deletionRequestModalOpen}
          onOpenChange={(open) => {
            setDeletionRequestModalOpen(open);
            if (!open) setDatasetToDelete(null);
          }}
          datasetId={datasetToDelete._id}
          datasetName={datasetToDelete.name}
        />
      )}
      <NewDatasetModal open={newDatasetOpen} onOpenChange={setNewDatasetOpen} />
    </DatasetsLayout>
  );
}
type DataPageHeaderProps = {
  setSearch: (value: string) => void;
  onFilterChange: (value: string, field: string) => void;
  filters?: Record<string, string>;
  createdByOptions: string[];
};

function DataPageHeader({
  setSearch,
  onFilterChange,
  filters,
  createdByOptions,
}: DataPageHeaderProps) {
  return (
    <div className="flex items-center w-full gap-8">
      <div className="flex gap-4 w-full">
        <h2 className="text-h5 sb flex flex-row items-center gap-2">
          <Database />
          Data
        </h2>
        <Input
          className=""
          placeholder="Search..."
          onChange={(e) => {
            setSearch(e.target.value);
          }}
        />
      </div>
      <div className="flex gap-3 w-full">
        <label className="text-sm font-medium text-gray-600 mt-2">
          Category
        </label>
        <Select
          className="border border-gray-300 !rounded-md text-sm"
          placeholder="Select a category"
          options={[{ label: "All", value: "" }, ...CATEGORY_OPTIONS]}
          value={
            filters?.["category"]
              ? [{ label: "All", value: "" }, ...CATEGORY_OPTIONS]?.find(
                  (opt) => opt.value === filters?.["category"]
                )
              : null
          }
          onChange={({ value }: { value: string }) =>
            onFilterChange(value, "category")
          }
        />
      </div>
      <div className="flex gap-3 w-full">
        <label className="text-sm font-medium text-gray-600 mt-2 whitespace-nowrap">
          Created By
        </label>
        <Select
          className="border border-neutral-200 !rounded-md text-sm"
          placeholder="Select..."
          options={[
            { label: "All", value: "" },
            ...(createdByOptions || []).map((option) => ({
              label: option,
              value: option,
            })),
          ]}
          value={
            filters?.["createdBy.email"]
              ? [
                  { label: "All", value: "" },
                  ...(createdByOptions || []).map((option) => ({
                    label: option,
                    value: option,
                  })),
                ]?.find((opt) => opt.value === filters?.["createdBy.email"])
              : null
          }
          onChange={({ value }: { value: string }) =>
            onFilterChange(value, "createdBy.email")
          }
        />
      </div>
    </div>
  );
}
