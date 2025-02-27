import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import { decamelize } from "humps";
import { Database, FileDigit, User } from "lucide-react";
import prettyBytes from "pretty-bytes";

import { Badge } from "@/components/Badge";
import StorageUsageBadge from "@/components/DiskUsageBadge";
import { Input } from "@/components/Input";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, { Column, SortBy } from "@/components/SimpleTable";
import StyledDateFromNow from "@/components/StyledDateFromNow";
import useCrudQuery from "@/hooks/useCrudQuery";

dayjs.extend(RelativeTime);

export const ROWS_PER_PAGE = 10;

const columns: Column[] = [
  {
    key: "name",
    label: "Name",
    sortable: true,
    headClassName: "w-full",
    cellClassName: "w-full",
  },
  {
    key: "id",
    label: "ID",
    sortable: true,
  },
  {
    key: "size",
    label: "Size",
    sortable: true,
    render: (value: number) => {
      return (
        <div className="flex flex-row items-center gap-1">
          <FileDigit size={16} />
          <div>{prettyBytes(value)}</div>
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
    format: (email: string) => {
      return email;
    },
    render: (_, email: string) => {
      return (
        <div className="flex flex-row items-center gap-2">
          <User size={16} />
          <div>{email}</div>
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
    render: (value) => <StyledDateFromNow value={value} />,
  },
  {
    label: "Updated At",
    key: "updatedAt",
    headClassName: "whitespace-nowrap w-[150px]",
    cellClassName: "w-[150px]",
    sortable: true,
    render: (value) => <StyledDateFromNow value={value} />,
  },
];

export function DataPage() {
  const {
    query: datasetsQuery,
    sortBy,
    setSortBy,
    page,
    setPage,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } = useCrudQuery<any[]>("datasets", {
    sortBy: {
      key: "updatedAt",
      direction: "desc",
    },
    fields: columns.map((col) => decamelize(col.key)),
  });

  const totalPages = datasetsQuery.data?.numPages || 1;

  function handleSortByChange(sortBy: SortBy) {
    setSortBy(sortBy);
  }

  function handlePageChange(page: number) {
    setPage(page);
  }

  return (
    <ListViewPageLayout
      header={<DataPageHeader />}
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
      <div className="flex flex-row items-center justify-start gap-4 w-full mb-4">
        <h2 className="text-h3">Test Dataset</h2>
        <div className="flex flex-row items-center gap-2">
          <Badge
            className="flex flex-row items-center gap-1 py-1.5"
            variant="gray"
          >
            <StyledDateFromNow value={dayjs("2025-02-12").toDate()} />
          </Badge>
          <StorageUsageBadge
            usedBytes={Math.pow(1000, 3) * 58}
            totalBytes={Math.pow(1000, 4)}
          />
        </div>
      </div>

      <SimpleTable
        className="h-[56px] bg-white"
        loading={datasetsQuery.isLoading}
        loadingSkeletonCount={ROWS_PER_PAGE}
        error={
          datasetsQuery.isError
            ? "An error occuurred while fetching datasets"
            : undefined
        }
        data={datasetsQuery.data?.items}
        stickyHeader
        sortedBy={sortBy}
        columns={columns}
        onSortedByChange={handleSortByChange}
      />
    </ListViewPageLayout>
  );
}

function DataPageHeader() {
  return (
    <div className="flex flex-row items-center justify-between gap-4 w-full">
      <h2 className="text-h5 sb flex flex-row items-center gap-2">
        <Database />
        Data
      </h2>
      <Input className="w-60" placeholder="Search..." />
    </div>
  );
}
