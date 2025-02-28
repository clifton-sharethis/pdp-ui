import dayjs from "dayjs";
import { decamelize } from "humps";
import { Database, Ellipsis, FileDigit, User } from "lucide-react";
import prettyBytes from "pretty-bytes";
import { useState } from "react";

import { Badge } from "@/components/Badge";
import {
  ClickCard,
  ClickCardContent,
  ClickCardTrigger,
} from "@/components/ClickCard";
import StorageUsageBadge from "@/components/DiskUsageBadge";
import { Input } from "@/components/Input";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import { Button } from "@/components/ShadcnButton";
import CollapsibleSidebarItem from "@/components/Sidebar/CollapsibleSidebarItem";
import {
  SidebarGroup,
  SidebarGroupContent,
} from "@/components/Sidebar/SidebarGroup";
import { SidebarGroupItem } from "@/components/Sidebar/SidebarGroupItem";
import SidebarItem, {
  SidebarItemProps,
} from "@/components/Sidebar/SidebarItem";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, { Column, SortBy } from "@/components/SimpleTable";
import StyledDateFromNow from "@/components/StyledDateFromNow";
import useCrudQuery from "@/hooks/useCrudQuery";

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
    key: "_id",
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
  _id: string;
  name: string;
  category: string;
  size?: number;
  createdBy: {
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export function DataPage() {
  const {
    query: datasetsQuery,
    sortBy,
    setSortBy,
    page,
    setPage,
  } = useCrudQuery<Dataset>("datasets", {
    sortBy: {
      key: "createdAt",
      direction: "asc",
    },
    fields: columns.map((col) => decamelize(col.key)),
  });

  const [datasetPopoverOpenId, setDatasetPopoverOpenId] = useState<
    string | null
  >(null);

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
            <SidebarGroup className="pr-0">
              <SidebarGroupContent>
                {datasetsQuery.data?.items.map((item: Dataset) => (
                  <div className="flex flex-row items-center gap-0 relative">
                    <SidebarGroupItem
                      key={item._id}
                      className="flex flex-row items-center justify-between flex-1 h-10"
                      href={`/datasets/${item._id}`}
                    >
                      {item.name}
                    </SidebarGroupItem>
                    <ClickCard
                      open={item._id === datasetPopoverOpenId}
                      onOpenChange={(open) => {
                        if (open) {
                          setDatasetPopoverOpenId(item._id);
                        } else {
                          setDatasetPopoverOpenId(null);
                        }
                      }}
                    >
                      <ClickCardTrigger asChild>
                        <Button
                          className="absolute right-0 top-0 rounded-md"
                          variant="ghost"
                          size="icon"
                        >
                          <Ellipsis size={16} />
                        </Button>
                      </ClickCardTrigger>
                      <ClickCardContent
                        side={"right"}
                        align={"start"}
                        sideOffset={12}
                        ghostOffset={16}
                        className="w-[280px]"
                      >
                        <PopoverMenuItem
                          onClick={() => {
                            setDatasetPopoverOpenId(null);
                            alert("Clone");
                          }}
                        >
                          Clone
                        </PopoverMenuItem>
                        <PopoverMenuItem
                          onClick={() => {
                            setDatasetPopoverOpenId(null);
                            alert("archive");
                          }}
                        >
                          Archive
                        </PopoverMenuItem>
                        <PopoverMenuItem
                          onClick={() => {
                            setDatasetPopoverOpenId(null);
                            alert("delete");
                          }}
                        >
                          Delete
                        </PopoverMenuItem>
                      </ClickCardContent>
                    </ClickCard>
                  </div>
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

function PopoverMenuItem({ children, ...props }: SidebarItemProps) {
  return (
    <SidebarItem
      className="text-sm rounded-md font-normal min-h-0 truncate"
      {...props}
    >
      {children}
    </SidebarItem>
  );
}
