import dayjs from "dayjs";
import { decamelize } from "humps";
import { Database, FileDigit, User } from "lucide-react";
import prettyBytes from "pretty-bytes";

import { Badge } from "@/components/Badge";
import StorageUsageBadge from "@/components/DiskUsageBadge";
import { Input } from "@/components/Input";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import CollapsibleSidebarItem from "@/components/Sidebar/CollapsibleSidebarItem";
import {
  SidebarGroup,
  SidebarGroupContent,
} from "@/components/Sidebar/SidebarGroup";
import { SidebarGroupItem } from "@/components/Sidebar/SidebarGroupItem";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, { Column, SortBy } from "@/components/SimpleTable";
import StyledDateFromNow from "@/components/StyledDateFromNow";
import useInMemoryCrudQuery from "@/hooks/useInMemoryCrudQuery";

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

interface Dataset extends Record<string, unknown> {
  name: string;
  id: string;
  size: number;
  category: string;
  createdBy: {
    email: string;
  };
  createdAt: string;
}

const datasets: Dataset[] = [
  {
    name: "Dataset 1",
    id: "1",
    size: 100,
    category: "Category 1",
    createdBy: { email: "john.doe@example.com" },
    createdAt: "2024-01-01",
  },
  {
    name: "Dataset 2",
    id: "2",
    size: 200 * 1000,
    category: "Category 2",
    createdBy: { email: "jane.doe@example.com" },
    createdAt: "2024-01-02",
  },
  {
    name: "Dataset 3",
    id: "3",
    size: 300 * 1000 * 1000,
    category: "Category 3",
    createdBy: { email: "john.smith@example.com" },
    createdAt: "2024-01-03",
  },
  {
    name: "Dataset 4",
    id: "4",
    size: 400 * 1000 * 1000 * 1000,
    category: "Category 4",
    createdBy: { email: "john.smith@example.com" },
    createdAt: "2024-01-04",
  },
];

export function DataPage() {
  const {
    query: datasetsQuery,
    sortBy,
    setSortBy,
    page,
    setPage,
  } = useInMemoryCrudQuery<Dataset>(
    datasets,
    {
      sortBy: {
        key: "createdAt",
        direction: "asc",
      },
      fields: columns.map((col) => decamelize(col.key)),
    },
    { queryKey: ["my-data", "table"] }
  );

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
      headerClassName="mb-0"
      footer={
        totalPages > 1 && (
          <SimplePagination
            totalPages={totalPages}
            currentPage={page}
            onPageChange={handlePageChange}
          />
        )
      }
      contentClassName="p-0"
    >
      <div className="flex flex-row gap-0 h-full [&>*]:px-4 [&>*]:py-6">
        <aside className="min-w-[250px] border-r h-full !px-2 flex flex-col gap-2">
          <CollapsibleSidebarItem label="My Data" open>
            <SidebarGroup>
              <SidebarGroupContent>
                {datasetsQuery.data?.items.map((item) => (
                  <SidebarGroupItem key={item.id} onClick={() => {}}>
                    {item.name}
                  </SidebarGroupItem>
                ))}
              </SidebarGroupContent>
            </SidebarGroup>
          </CollapsibleSidebarItem>
          <CollapsibleSidebarItem label="Subscribed Data" open={false}>
            <SidebarGroup>
              <SidebarGroupContent>
                {datasetsQuery.data?.items.map((item) => (
                  <SidebarGroupItem key={item.id} onClick={() => {}}>
                    {item.name}
                  </SidebarGroupItem>
                ))}
              </SidebarGroupContent>
            </SidebarGroup>
          </CollapsibleSidebarItem>
        </aside>
        <div className="flex flex-col gap-2 flex-1">
          <div className="flex flex-row items-center justify-start gap-4 w-full mb-4">
            <h2 className="text-h3">My Data</h2>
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
        </div>
      </div>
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
