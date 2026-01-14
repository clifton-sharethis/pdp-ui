import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import { decamelize } from "humps";
import { Edit2, ListFilterPlus, PackageCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import { Badge } from "@/components/Badge";
import CustomFieldsSearchPopover from "@/components/CustomFieldsSearchPopover";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import { SearchInput } from "@/components/SearchInput";
import Select from "@/components/Select";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, { Column, SortBy } from "@/components/SimpleTable";
import SimpleTooltip from "@/components/SimpleTooltip";
import Button from "@/components/ui/ShadcnButton";
import useCrudQuery, { ROWS_PER_PAGE } from "@/hooks/useCrudQuery";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { exportToCSV } from "@/lib/csv-export";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { truncateArray } from "@/lib/utils/truncateArray";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import { Audience } from "@/models/Audience";
import { DeliveryCustomField } from "@/models/Organization";
import { useTaxonomiesQuery } from "@/queries/taxonomy";
import { useUserStore } from "@/stores/use-user-store";

dayjs.extend(RelativeTime);

type Tag = { label: string; value: string } | string;

const csvConfig = [
  {
    key: "name",
    label: "Name",
  },
  {
    key: "destinations",
    label: "Segment Ids",
    explode: true,
    render: (row: Audience) =>
      row.destinations?.map((d) => `${d.name || ""}: ${d.external_id || ""}`) ??
      "-",
  },
  {
    key: "destination_sizes",
    label: "Estimated Sizes",
    explode: true,
    render: (row: Audience) =>
      row.destinations
        ?.map((dest) => {
          const size = row.destination_sizes?.[dest.slug];
          return size
            ? `${dest.name}: ${formatHumanReadableNumber(size)}`
            : null;
        })
        .filter((dest): dest is string => dest !== null) ?? "-",
  },
  {
    key: "status",
    label: "Status",
    render: (row: Audience) => {
      const statusLabelMap: Record<string, string> = {
        draft: "Draft",
        approved: "Approved",
        archived: "Archived",
        processed: "Processed",
        deleted: "Deleted",
      };
      return statusLabelMap[row.status ?? ""] || row.status;
    },
  },
  {
    key: "apa.taxonomy._id",
    label: "Type",
    render: (row: Audience) => {
      const taxonomyId = row?.apa?.taxonomy?._id;
      if (taxonomyId) {
        return "Taxonomy";
      }
      return "Custom";
    },
  },
  {
    key: "apa.tags",
    label: "Tags",
    render: (row: Audience) =>
      row.apa?.tags
        ?.map((tag: Tag) =>
          typeof tag === "string" ? tag : (tag.label ?? tag.value)
        )
        .join(", ") ?? "-",
  },
  {
    key: "created_by.email",
    label: "Created By",
  },
  {
    key: "updated_at",
    label: "Updated At",
    render: (row: Audience) => dayjs(row.updated_at).format("YYYY-MM-DD"),
  },
];

const columns: Column<Audience>[] = [
  {
    key: "name",
    label: "Name",
    sortable: true,
    headClassName: "w-full",
    cellClassName: "w-full",
    render: (_, __, row: Audience) => {
      const conversationId =
        // @ts-expect-error: conversationId/covnersation_id may exist depending on backend response
        row.apa?.conversationId || row.apa?.conversation_id;
      const isClickable = !!conversationId && !row.apa?.conversation_deleted;

      return (
        <div className="flex flex-row items-center gap-2 w-full">
          <div className={isClickable ? "group-hover/row:underline" : ""}>
            {row.name}
          </div>
        </div>
      );
    },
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
    key: "apa.taxonomy._id",
    label: "Type",
    headClassName: "w-24",
    cellClassName: "w-24",
    render: () => {
      return "Taxonomy";
    },
    noValueRender: () => {
      return "Custom";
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
  const { data: organizationData } = useCurrentOrganization();
  const { _id: userId, currentOrganization } = useUserStore();
  const [deliveryFilters, setDeliveryFilters] = useState<
    Record<string, string> | undefined
  >({});
  const [deliverySearch, setDeliverySearch] = useState<string>("");

  const [deliverySortBy, setDeliverySortBy] = useState<SortBy | undefined>({
    key: "updatedAt",
    direction: "desc",
  });

  const columnsWithCustomDeliveryFields = useMemo(
    () =>
      organizationData?.organization?.audienceDeliveryFields?.map((field) => ({
        label: field.label,
        key: `pdp_audience_delivery_fields`,
        render: (_value: unknown, _formatted: string, row: Audience) => {
          const fieldName = field.label.toLowerCase().replace(/\s+/g, "_");
          const value =
            row.pdp_audience_delivery_fields &&
            (row.pdp_audience_delivery_fields as Record<string, unknown>)[
              fieldName
            ];
          return value ? (
            <span>{String(value)}</span>
          ) : (
            <span className="text-sm text-neutral-300 italic">—</span>
          );
        },
      })) || [],
    [organizationData?.organization?.audienceDeliveryFields]
  );

  const allColumns = useMemo(
    () => [...columns, ...columnsWithCustomDeliveryFields],
    [columnsWithCustomDeliveryFields]
  );

  const {
    query: audiences,
    sortBy,
    setSortBy,
    page,
    setPage,
    filters,
    setFilters,
    search,
    setSearch,
  } = useCrudQuery<Audience>(
    "organizations/audiences",
    {
      sortBy: {
        key: "updatedAt",
        direction: "desc",
      },
      fields: [
        ...allColumns
          .map((col) => decamelize(col.key))
          .filter((field) => field !== "apa.taxonomy._id"),
      ],
    },
    { transformPayload: false }
  );

  const createdByOptionsQuery = useQuery({
    queryKey: ["audiences", "createdByOptions", userId, currentOrganization],
    queryFn: () => API.getAudienceCreatedByOptions(),
  });

  const publicTaxonomiesQuery = useQuery({
    queryKey: ["taxonomies", "public"],
    queryFn: () => API.getPublicTaxonomies(),
  });

  const { query: organizationTaxonomiesQuery } = useTaxonomiesQuery();

  const taxonomyOptions = useMemo(() => {
    const publicTaxonomies = publicTaxonomiesQuery.data || [];
    const orgTaxonomies = organizationTaxonomiesQuery.data?.items || [];

    const allTaxonomies = [...publicTaxonomies, ...orgTaxonomies];

    return allTaxonomies.map((taxonomy) => ({
      label: taxonomy.name,
      value: taxonomy._id,
    }));
  }, [publicTaxonomiesQuery.data, organizationTaxonomiesQuery.data?.items]);

  const statusOptions = [
    { label: "All", value: "" },
    { label: "Approved", value: "approved" },
    { label: "Processed", value: "processed" },
    { label: "Archived", value: "archived" },
    { label: "Deleted", value: "deleted" },
  ];

  const totalPages = audiences.data?.numPages || 1;

  const handleDownloadAsCSV = async () => {
    try {
      const apiParams = {
        ...Object.entries(deliveryFilters || []).reduce(
          (result, [key, value]) => ({ ...result, [decamelize(key)]: value }),
          {}
        ),
        fields: allColumns
          .map((col) => decamelize(col.key))
          .filter((field) => field !== "apa.taxonomy._id"),
        q: deliverySearch,
        sort: deliverySortBy?.key
          ? decamelize(
              `${deliverySortBy.key},${deliverySortBy.direction === "desc" ? -1 : 1}`
            )
          : undefined,
      };
      const response = await API.getCrud<Audience>(
        "organizations/audiences",
        apiParams,
        false
      );

      // Dynamically create CSV config for custom delivery fields
      const csvConfigsWithCustomDeliveryFields =
        organizationData?.organization?.audienceDeliveryFields?.map(
          (field) => ({
            label: field.label,
            key: "pdp_audience_delivery_fields",
            render: (row: Audience) => {
              const fieldName = field.label.toLowerCase().replace(/\s+/g, "_");
              const value =
                row.pdp_audience_delivery_fields &&
                (row.pdp_audience_delivery_fields as Record<string, unknown>)[
                  fieldName
                ];
              return value ? String(value) : "";
            },
          })
        ) || [];

      const allCSVConfig = [
        ...csvConfig,
        ...csvConfigsWithCustomDeliveryFields,
      ];

      exportToCSV(
        response?.items || [],
        allCSVConfig,
        `${currentOrganization?.name}-${dayjs().format("MM-D-YYYY")}-deliveries.csv`
      );
    } catch (error) {
      toast.error("Error while downloading deliveries as CSV");
      console.error("Error while downloading deliveries as CSV:", error);
    }
  };

  function handleSortByChange(sortBy: SortBy) {
    setSortBy(sortBy);
    setDeliverySortBy(sortBy);
  }

  function handlePageChange(page: number) {
    setPage(page);
  }

  function handleSearchClear() {
    setSearch("");
    setDeliverySearch("");
  }

  const updateFilters = (value: string, field: string) => {
    if (value) {
      setFilters((filters) => ({
        ...filters,
        [field]: value,
      }));
      setDeliveryFilters({
        ...deliveryFilters,
        [field]: value,
      });
    } else {
      setFilters((filters) => {
        const newFilters = { ...filters };
        delete newFilters[field];
        return newFilters;
      });
      setDeliveryFilters(() => {
        const newFilters = { ...deliveryFilters };
        delete newFilters[field];
        return newFilters;
      });
    }
  };

  const handleRowAction = (actionId: string, audience: Audience) => {
    if (actionId === "go-audience-delivery") {
      handleRowClick(audience);
    }
  };

  const handleRowClick = (audience: Audience) => {
    const conversationId =
      // @ts-expect-error: conversationId/covnersation_id may exist depending on backend response
      audience.apa?.conversationId || audience.apa?.conversation_id;

    if (conversationId) {
      // Check if the delivery is linked to a taxonomy
      const taxonomyId = audience.apa?.taxonomy?._id;
      const nodeId = audience.apa?.taxonomy?.node_id;

      if (taxonomyId && nodeId) {
        // Route to taxonomy-based audience delivery
        navigate(
          `/taxonomy-management/${taxonomyId}/audience/${nodeId}/audience-delivery`
        );
      } else if (audience?.apa?.conversation_deleted !== true) {
        // Keep the current route for non-taxonomy deliveries
        navigate(`/conversations/${conversationId}/audience-delivery`);
      }
    }
  };

  return (
    <ListViewPageLayout
      header={
        <div className="flex flex-row items-center justify-between gap-4 w-full">
          <h2 className="text-h5 sb flex flex-row items-center gap-2">
            <PackageCheck />
            Audiences
          </h2>
        </div>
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
      <div className="my-4 px-4 flex flex-col sm:flex-row gap-2 w-full items-center justify-end [&>*:first-child]:flex-1">
        <div className="flex flex-col gap-1 flex-1">
          <label className="text-xs font-medium text-gray-600 invisible">
            Search
          </label>
          <SearchInput
            placeholder="Search audiences..."
            value={search || ""}
            onChange={(e) => {
              setSearch(e.target.value);
              setDeliverySearch(e.target.value);
            }}
            onClear={handleSearchClear}
          />
        </div>

        <div className="flex flex-row gap-2 sm:flex-nowrap flex-wrap">
          {organizationData?.organization?.taxonomyFeatures?.enabled && (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">
                Filter by Taxonomy
              </label>
              <Select
                className="border border-neutral-200 !rounded-md text-sm"
                placeholder="Select..."
                options={[{ label: "All", value: "" }, ...taxonomyOptions]}
                value={
                  filters?.["apa.taxonomy._id"]
                    ? [{ label: "All", value: "" }, ...taxonomyOptions]?.find(
                        (opt) => opt.value === filters?.["apa.taxonomy._id"]
                      )
                    : null
                }
                onChange={({ value }: { value: string }) =>
                  updateFilters(value, "apa.taxonomy._id")
                }
              />
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600">
              Filter by Status
            </label>
            <Select
              className="border border-neutral-200 !rounded-md text-sm"
              placeholder="Select..."
              options={statusOptions}
              value={
                filters?.["status"]
                  ? statusOptions?.find(
                      (opt) => opt.value === filters?.["status"]
                    )
                  : null
              }
              onChange={({ value }: { value: string }) =>
                updateFilters(value, "status")
              }
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600">
              Filter by Created By
            </label>
            <Select
              className="border border-neutral-200 !rounded-md text-sm"
              placeholder="Select..."
              options={[
                { label: "All", value: "" },
                ...(createdByOptionsQuery.data || []).map((option) => ({
                  label: option,
                  value: option,
                })),
              ]}
              value={
                filters?.["createdBy.email"]
                  ? [
                      { label: "All", value: "" },
                      ...(createdByOptionsQuery.data || []).map((option) => ({
                        label: option,
                        value: option,
                      })),
                    ]?.find((opt) => opt.value === filters?.["createdBy.email"])
                  : null
              }
              onChange={({ value }: { value: string }) =>
                updateFilters(value, "createdBy.email")
              }
              menu={{ width: "max-content", right: 0, left: "auto" }}
              autosize={true}
            />
          </div>
          {organizationData?.organization?.audienceDeliveryFields?.length ? (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">
                Filter by Custom Fields
              </label>
              <CustomFieldsSearchPopover
                className="max-h-[250px] rounded-md"
                trigger={
                  <Button className="border-[1px] rounded-[6px]" variant="outline">
                    Enter Custom Fields
                    <div
                      className={cn(
                        "ml-2 rounded-full bg-royal text-white w-6 h-6 text-sm flex items-center justify-center"
                      )}
                    >
                      {
                        organizationData.organization.audienceDeliveryFields.filter(
                          (field: DeliveryCustomField) => {
                            const fieldName = field.label
                              .toLowerCase()
                              .replace(/\s+/g, "_");
                            const value =
                              filters?.[
                                `pdp_audience_delivery_fields.${fieldName}`
                              ];
                            return value && value.length > 0;
                          }
                        ).length
                      }
                    </div>
                    <span className="ml-2">
                      {" "}
                      <ListFilterPlus size={16} />
                    </span>
                  </Button>
                }
                schema={organizationData.organization.audienceDeliveryFields.map(
                  (field: DeliveryCustomField) => {
                    const fieldName = field.label
                      .toLowerCase()
                      .replace(/\s+/g, "_");
                    return {
                      label: field.label,
                      value:
                        filters?.[
                          `pdp_audience_delivery_fields.${fieldName}`
                        ] || "",
                      onchange: (inputValue: string) => {
                        updateFilters(
                          inputValue,
                          `pdp_audience_delivery_fields.${fieldName}`
                        );
                      },
                    };
                  }
                )}
              />
            </div>
          ) : null}
          <Button
            type="submit"
            className="self-end py-2"
            onClick={handleDownloadAsCSV}
          >
            Download as CSV
          </Button>
        </div>
      </div>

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
        columns={allColumns}
        actions={actions}
        onActionTrigger={handleRowAction}
        onRowClick={handleRowClick}
        onSortedByChange={handleSortByChange}
      />
    </ListViewPageLayout>
  );
}
