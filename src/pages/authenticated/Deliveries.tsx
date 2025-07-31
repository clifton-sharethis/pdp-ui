import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import { decamelize } from "humps";
import { Edit2, PackageCheck } from "lucide-react";
import { useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";

import { Badge } from "@/components/Badge";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import Select from "@/components/Select";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, { Column, SortBy } from "@/components/SimpleTable";
import SimpleTooltip from "@/components/SimpleTooltip";
import useCrudQuery, { ROWS_PER_PAGE } from "@/hooks/useCrudQuery";
import { API } from "@/lib/services/api";
import { truncateArray } from "@/lib/utils/truncateArray";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import { Audience } from "@/models/Audience";
import { useUserStore } from "@/stores/use-user-store";

dayjs.extend(RelativeTime);

type Tag = { label: string; value: string } | string;

const columns: Column<Audience>[] = [
  {
    key: "name",
    label: "Name",
    sortable: true,
    headClassName: "w-full",
    cellClassName: "w-full",
  },
  {
    key: "destinations",
    label: "Segment Id",
    headClassName: "w-full",
    cellClassName: "w-full",
    render: (_value: unknown, _formatted: string, row: Audience) => {
      const destinations = row?.destinations;
      if (destinations?.length) {
        return destinations.map((dest, index) => (
          <div key={index}>
            <span>{dest.name}</span>:{" "}
            {(dest?.external_id?.length ?? 0) > 20 ? (
              <SimpleTooltip value={dest.external_id || ""} side="bottom">
                <span className="truncate align-middle cursor-pointer">
                  {(dest.external_id ?? "").slice(0, 20) + " …"}
                </span>
              </SimpleTooltip>
            ) : (
              <span>{dest.external_id}</span>
            )}
          </div>
        ));
      }

      return <div>"-"</div>;
    },
  },
  {
    key: "destination_sizes",
    label: "Estimated Size",
    headClassName: "w-full",
    cellClassName: "w-full",
    render: (_value: unknown, _formatted: string, row: Audience) => {
      const destinationSizes = row?.destination_sizes;
      const destinations = row?.destinations;
      if (destinationSizes && Object.keys(destinationSizes).length > 0) {
        return Object.entries(destinationSizes).map(([name, value], index) => {
          const matchedDestination = destinations?.find(
            (dest) => dest.slug === name
          );
          const displayName = matchedDestination
            ? matchedDestination?.name
            : name;
          return (
            <div key={index}>
              <span>{displayName}</span>:{" "}
              <span>{formatHumanReadableNumber(value)}</span>
            </div>
          );
        });
      }
      return <div>-</div>;
    },
  },
  {
    key: "status",
    label: "Status",
    sortable: true,
    cellClassName: "w-[150px]",
    format: (value) => {
      const statusLabelMap: Record<string, string> = {
        draft: "Draft",
        approved: "Approved",
        archived: "Archived",
        processed: "Processed",
        deleted: "Deleted",
      };
      return statusLabelMap[`${value}`] || `${value}`;
    },
    render: (status, label: string) => {
      return (
        <Badge
          variant="outline"
          className={twMerge(
            "rounded-md p-1.5 font-semibold w-24 justify-center",
            status === "draft" && "bg-neutral-600 text-neutral-100",
            status === "approved" && "bg-yellow-500 text-white",
            status === "processed" && "bg-green-600 text-white",
            status === "archived" &&
              "bg-transparent border border-red-500 text-red-500",
            status === "deleted" && "bg-transparent bg-red-500 text-white"
          )}
        >
          {label}
        </Badge>
      );
    },
  },
  {
    key: "apa",
    label: "Tags",
    headClassName: "w-48",
    cellClassName: "w-48",
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    render: (apa: any) => {
      const tags = apa.tags;
      if (!tags?.length) {
        return null;
      }

      const truncatedTags = truncateArray<Tag>(tags, 3);

      return (
        <div className="flex flex-wrap gap-1 w-48">
          {truncatedTags.items.map((tag) => (
            <Badge
              key={typeof tag === "string" ? tag : tag.value}
              variant="gray"
            >
              {typeof tag === "string" ? tag : tag.label || tag.value}
            </Badge>
          ))}
          {truncatedTags.remaining !== null && (
            <Badge variant="gray">+{truncatedTags.remaining} more</Badge>
          )}
        </div>
      );
    },
  },
  {
    key: "created_by.email",
    label: "Created By",
    sortable: true,
  },
  {
    label: "Updated At",
    key: "updated_at",
    headClassName: "whitespace-nowrap w-[150px]",
    cellClassName: "w-[150px]",
    sortable: true,
    format: (value) => {
      return dayjs(`${value}`).format("YYYY-MM-DD");
    },
  },
];

const actions = [
  {
    id: "go-audience-delivery",
    icon: <Edit2 />,
    tooltip: "Edit Delivery",
  },
];

export function Deliveries() {
  const navigate = useNavigate();

  const { _id: userId, currentOrganization } = useUserStore();

  const {
    query: audiences,
    sortBy,
    setSortBy,
    page,
    setPage,
    filters,
    setFilters,
  } = useCrudQuery<Audience>(
    "organizations/audiences",
    {
      sortBy: {
        key: "updatedAt",
        direction: "desc",
      },
      fields: columns.map((col) => decamelize(col.key)),
    },
    { transformPayload: false }
  );

  const createdByOptionsQuery = useQuery({
    queryKey: ["audiences", "createdByOptions", userId, currentOrganization],
    queryFn: () => API.getAudienceCreatedByOptions(),
  });

  const tagOptionsQuery = useQuery({
    queryKey: ["audiences", "tagOptions", userId, currentOrganization],
    queryFn: () => API.getAudienceTagOptions(),
    select: (data) =>
      Array.from(new Set(data.flat())).map(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (tag: any) => tag.label || String(tag)
      ),
  });

  const totalPages = audiences.data?.numPages || 1;

  function handleSortByChange(sortBy: SortBy) {
    setSortBy(sortBy);
  }

  function handlePageChange(page: number) {
    setPage(page);
  }

  const handleRowAction = (actionId: string, audience: Audience) => {
    const conversationId =
      // @ts-expect-error: conversationId/covnersation_id may exist depending on backend response
      audience.apa?.conversationId || audience.apa?.conversation_id;
    if (actionId === "go-audience-delivery" && conversationId) {
      navigate(`/conversations/${conversationId}/audience-delivery`);
      return;
    }
  };

  return (
    <ListViewPageLayout
      header={
        <AudienceHeader
          createdByFilter={filters?.["createdBy.email"] || null}
          createdByOptions={[
            { label: "All", value: "" },
            ...(createdByOptionsQuery.data || []).map((option) => ({
              label: option,
              value: option,
            })),
          ]}
          onCreatedByFilter={(value) => {
            if (value) {
              setFilters((filters) => ({
                ...filters,
                "createdBy.email": value,
              }));
            } else {
              setFilters((filters) => {
                const newFilters = { ...filters };
                delete newFilters["createdBy.email"];
                return newFilters;
              });
            }
          }}
          tagsFilter={filters?.["apa.tags"] || null}
          tagsOptions={[
            { label: "All", value: "" },
            ...(tagOptionsQuery.data || []).map((option) => ({
              label: option,
              value: option,
            })),
          ]}
          onTagsFilterChange={(value) => {
            if (value) {
              setFilters((filters) => ({
                ...filters,
                "apa.tags": value,
              }));
            } else {
              setFilters((filters) => {
                const newFilters = { ...filters };
                delete newFilters["apa.tags"];
                return newFilters;
              });
            }
          }}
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
      <SimpleTable<Audience>
        headerClassName="sticky top-[54px] z-10"
        loading={audiences.isLoading}
        loadingSkeletonCount={ROWS_PER_PAGE}
        error={
          audiences.isError
            ? "An error occuurred while fetching audiences"
            : undefined
        }
        data={audiences.data?.items}
        sortedBy={sortBy}
        columns={columns}
        actions={actions}
        onActionTrigger={handleRowAction}
        onSortedByChange={handleSortByChange}
      />
    </ListViewPageLayout>
  );
}

interface AudienceHeaderProps {
  tagsFilter?: string | null;
  tagsOptions?: { label: string; value: string }[];
  onTagsFilterChange?: (tagsFilter: string) => void;
  createdByFilter?: string | null;
  createdByOptions?: { label: string; value: string }[];
  onCreatedByFilter?: (createdByFilter: string) => void;
}

function AudienceHeader({
  tagsFilter,
  tagsOptions,
  onTagsFilterChange,
  createdByFilter,
  createdByOptions,
  onCreatedByFilter,
}: AudienceHeaderProps) {
  return (
    <div className="flex flex-row items-center justify-between gap-4 w-full">
      <h2 className="text-h5 sb flex flex-row items-center gap-2">
        <PackageCheck />
        Audiences
      </h2>
      <div className="hidden sm:flex flex-row items-center gap-2 ">
        <Select
          className="border border-neutral-200 !rounded-md text-sm"
          placeholder="Filter by Tag..."
          options={tagsOptions}
          value={
            tagsFilter ? { label: tagsFilter, value: tagsFilter } : tagsFilter
          }
          onChange={({ value }: { value: string }) =>
            onTagsFilterChange?.(value)
          }
        />
        <Select
          className="border border-neutral-200 !rounded-md text-sm"
          placeholder="Created By..."
          options={createdByOptions}
          value={
            createdByFilter
              ? { label: createdByFilter, value: createdByFilter }
              : createdByFilter
          }
          onChange={({ value }: { value: string }) =>
            onCreatedByFilter?.(value)
          }
          menu={{ width: "max-content", right: 0, left: "auto" }}
          autosize={true}
        />
      </div>
    </div>
  );
}
