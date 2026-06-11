import { useQuery, keepPreviousData } from "@tanstack/react-query";
import dayjs from "dayjs";
import { decamelize } from "humps";
import { ArrowUpDown, Download, Plus, Users, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

import { AudienceDeliveryCardProps } from "@/components/AudienceDeliveryCard";
import AudienceFiltersPopover, {
  AudienceListFilters,
} from "@/components/AudienceFiltersPopover";
import AudienceSortPopover, {
  AudienceSort,
} from "@/components/AudienceSortPopover";
import { Badge } from "@/components/Badge";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import { SearchInput } from "@/components/SearchInput";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, { Column } from "@/components/SimpleTable";
import SimpleTooltip from "@/components/SimpleTooltip";
import { StatusBadge } from "@/components/StatusBadge";
import Button from "@/components/ui/ShadcnButton";
import { ROWS_PER_PAGE } from "@/hooks/useCrudQuery";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { exportToCSV } from "@/lib/csv-export";
import { API } from "@/lib/services/api";
import { audienceDeliveryStatusToIntent } from "@/lib/statusIntentMaps";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import { Audience } from "@/models/Audience";
import { Taxonomy } from "@/models/Taxonomy";
import { useTaxonomiesQuery } from "@/queries/taxonomy";

type Option = { label: string; value: string };

export const STATUS_OPTIONS: ReadonlyArray<Option> = [
  { label: "All", value: "" },
  { label: "Approved", value: "approved" },
  { label: "Processed", value: "processed" },
  { label: "Archived", value: "archived" },
  { label: "Deleted", value: "deleted" },
] as const;

function mapStringsToOptions(values: string[] = []): Option[] {
  return values.map((v) => ({ label: v, value: v }));
}

function mapTaxonomiesToOptions(values: Taxonomy[] = []): Option[] {
  return values.map((t) => ({ label: t.name, value: t._id }));
}

export function useCreatedByOptions() {
  return useQuery<Option[]>({
    queryKey: ["audiences", "createdByOptions"],
    queryFn: async () => {
      const result = await API.getAudienceCreatedByOptions();
      return mapStringsToOptions(result);
    },
  });
}

export function useTaxonomyOptions() {
  const publicTaxonomiesQuery = useQuery({
    queryKey: ["taxonomies", "public"],
    queryFn: () => API.getPublicTaxonomies(),
  });

  const { query: orgTaxonomiesQuery } = useTaxonomiesQuery();

  const combined = useMemo(() => {
    const publicItems = publicTaxonomiesQuery.data ?? [];
    const orgItems = orgTaxonomiesQuery.data?.items ?? [];
    return mapTaxonomiesToOptions([...publicItems, ...orgItems]);
  }, [publicTaxonomiesQuery.data, orgTaxonomiesQuery.data?.items]);

  const isLoading =
    publicTaxonomiesQuery.isLoading || orgTaxonomiesQuery.isLoading;
  const isError = publicTaxonomiesQuery.isError || orgTaxonomiesQuery.isError;

  return { options: combined, isLoading, isError };
}

function useAudiencesContent({
  page,
  limit,
  search,
  filters,
  sort,
}: {
  page: number;
  limit: number;
  search?: string;
  filters?: AudienceListFilters;
  sort: AudienceSort;
}) {
  return useQuery<{ items: any[]; count: number }>({
    queryKey: ["audiences", "list", { page, limit, search, filters, sort }],
    queryFn: async () => {
      const response = await fetchAudiences({
        filters: filters ?? {},
        search: search ?? "",
        sort,
        page,
        limit,
        transformPayload: true,
      });
      return response as { items: any[]; count: number };
    },
    placeholderData: keepPreviousData,
    select: (data) => data,
  });
}

const AUDIENCE_FIELDS_CAMEL = [
  "name",
  "destinations",
  "destinationSizes",
  "status",
  "apa",
  "createdBy.email",
  "updatedAt",
  "countries",
  "pdpAudienceDeliveryFields",
] as const;

type FetchArgs = {
  filters: AudienceListFilters;
  search: string;
  sort: AudienceSort;
  page?: number;
  limit?: number;
  transformPayload: boolean;
};

function buildAudienceApiParams({
  filters,
  search,
  sort,
  page,
  limit,
}: Omit<FetchArgs, "transformPayload">) {
  const params: Record<string, string | string[] | number | undefined> = {
    q: search || undefined,
    sort: decamelize(`${sort.key},${sort.direction}`),
    fields: AUDIENCE_FIELDS_CAMEL.map((f) => decamelize(f)),
    "apa.taxonomy._id": filters?.taxonomyIds?.length
      ? filters?.taxonomyIds?.join(",")
      : undefined,
    "created_by.email": filters?.createdBy?.length
      ? filters?.createdBy?.join(",")
      : undefined,
    status: filters?.statuses?.length
      ? filters?.statuses?.join(",")
      : undefined,
    "destinations.external_id": filters?.destinations?.length
      ? filters?.destinations?.join(",")
      : undefined,
    "apa.tags": filters?.tags?.length ? filters?.tags?.join(",") : undefined,
  };

  if (page !== undefined && limit !== undefined) {
    params.limit = limit;
    params.skip = (page - 1) * limit;
  }

  const customFieldParams = Object.entries(filters?.customFields ?? {}).reduce<
    Record<string, string>
  >((acc, [key, val]) => {
    if (val) acc[`pdp_audience_delivery_fields.${key}`] = val;
    return acc;
  }, {});

  Object.assign(params, customFieldParams);
  return params;
}

async function fetchAudiences({
  filters,
  search,
  sort,
  page,
  limit,
  transformPayload,
}: FetchArgs) {
  const apiParams = buildAudienceApiParams({
    filters,
    search,
    sort,
    page,
    limit,
  });
  return API.getCrud<Audience>(
    "organizations/audiences",
    apiParams,
    transformPayload
  );
}

function mapAudienceToCardProps(audience: Audience): AudienceDeliveryCardProps {
  const segmentDisplay = audience?.destinations
    ?.map(
      (d: any) => `${d?.name ?? ""}: ${d?.externalId ?? d?.external_id ?? ""}`
    )
    .join(", ");

  const isTaxonomy = Boolean(audience?.apa?.taxonomy?._id);
  const typeLabel = isTaxonomy ? "Taxonomy" : "Custom";

  const destinationSizes = (audience as any)?.destinationSizes ?? {};
  const estimatedSizes: string[] = (() => {
    if (!audience?.destinations || !destinationSizes) return [];
    const normalize = (val?: string) =>
      String(val ?? "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
    const entries = Object.entries(destinationSizes) as Array<[string, number]>;
    return entries.map(([key, value]) => {
      const matched = audience.destinations?.find(
        (dest: any) =>
          normalize(dest?.slug) === normalize(key) ||
          normalize(dest?.name) === normalize(key)
      );
      const displayName = matched?.name ?? key;
      return `${displayName}: ${formatHumanReadableNumber(value)}`;
    });
  })();

  const link = isTaxonomy
    ? `/taxonomy-management/${audience?.apa?.taxonomy?._id}/audience/${audience?.apa?.taxonomy?.nodeId}/audience-delivery`
    : `/conversations/${audience?.apa?.conversationId}/audience-delivery`;

  return {
    id: audience?._id,
    name: audience?.name ?? "",
    updatedAt: audience?.updatedAt
      ? dayjs(audience.updatedAt).format("YYYY-MM-DD")
      : "-",
    segmentDisplay,
    createdByEmail: audience.createdBy?.email ?? "",
    tags: audience?.apa?.tags ?? [],
    status: audience?.status as AudienceDeliveryCardProps["status"],
    typeLabel,
    estimatedSizes,
    country:
      Array.isArray(audience?.countries) && audience.countries.length > 0
        ? audience.countries.join(", ")
        : "—",
    link,
    customFields: (() => {
      const raw = (audience as any)?.pdpAudienceDeliveryFields ?? {};
      const toLabel = (k: string) =>
        k
          .replace(/[_\-]+/g, " ")
          .replace(/([a-z])([A-Z])/g, "$1 $2")
          .replace(/\s+/g, " ")
          .trim()
          .replace(/^./, (s) => s.toUpperCase());
      return Object.entries(raw)
        .filter(
          ([_, v]) => v !== undefined && v !== null && String(v).length > 0
        )
        .map(([k, v]) => ({ label: toLabel(k), value: String(v) }));
    })(),
  };
}

async function downloadAudiencesCsv(args: {
  filters: AudienceListFilters;
  search: string;
  sort: AudienceSort;
  audienceDeliveryFields?: { label: string }[];
  organizationName?: string;
}) {
  const { filters, search, sort, audienceDeliveryFields, organizationName } =
    args;

  const response = await fetchAudiences({
    filters,
    search,
    sort,
    transformPayload: false,
  });

  const csvConfig = [
    { key: "name", label: "Name" },
    {
      key: "destinations",
      label: "Segment Ids",
      explode: true,
      render: (row: any) =>
        row.destinations?.map(
          (d: any) =>
            `${d?.name || ""}: ${d?.external_id || d?.externalId || ""}`
        ) ?? "-",
    },
    {
      key: "destination_sizes",
      label: "Estimated Sizes",
      explode: true,
      render: (row: any) =>
        row.destinations
          ?.map((dest: any) => {
            const size = row.destination_sizes?.[dest.slug];
            return size
              ? `${dest.name}: ${formatHumanReadableNumber(size)}`
              : null;
          })
          .filter((x: any) => x !== null) ?? "-",
    },
    { key: "status", label: "Status" },
    {
      key: "apa.taxonomy._id",
      label: "Type",
      render: (row: any) => (row?.apa?.taxonomy?._id ? "Taxonomy" : "Custom"),
    },
    {
      key: "apa.tags",
      label: "Tags",
      render: (row: any) =>
        row.apa?.tags
          ?.map((t: any) =>
            typeof t === "string" ? t : (t?.label ?? t?.value)
          )
          .join(", ") ?? "-",
    },
    { key: "created_by.email", label: "Created By" },
    {
      key: "updated_at",
      label: "Updated At",
      render: (row: any) => dayjs(row.updated_at).format("YYYY-MM-DD"),
    },
  ];

  const csvConfigsWithCustomDeliveryFields =
    audienceDeliveryFields?.map((field) => ({
      label: field.label,
      key: "pdp_audience_delivery_fields",
      render: (row: any) => {
        const fieldName = field.label.toLowerCase().replace(/\s+/g, "_");
        const value =
          row.pdp_audience_delivery_fields &&
          (row.pdp_audience_delivery_fields as Record<string, unknown>)[
            fieldName
          ];
        return value ? String(value) : "";
      },
    })) || [];

  exportToCSV(
    response?.items || [],
    [...csvConfig, ...csvConfigsWithCustomDeliveryFields],
    `${organizationName ?? "organization"}-${dayjs().format(
      "MM-D-YYYY"
    )}-audiences.csv`
  );
}

type AudienceRow = AudienceDeliveryCardProps;

function renderAudienceDetails(row: AudienceRow) {
  const hasFields = (row.customFields?.length ?? 0) > 0;
  const hasTags = row.tags.length > 0;

  if (!hasFields && !hasTags) {
    return (
      <span className="italic text-neutral-300 text-sm">
        No additional details.
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-start gap-x-8 gap-y-3 py-2 text-xs">
      {row.customFields?.map((cf, idx) => (
        <div key={`${cf.label}-${idx}`} className="flex flex-col">
          <span className="font-semibold text-neutral-900">{cf.label}</span>
          <span>{cf.value}</span>
        </div>
      ))}
      {hasTags && (
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-neutral-900">Tags</span>
          <div className="flex flex-wrap gap-1">
            {row.tags.map((tag, idx) => (
              <Badge key={`${tag}-${idx}`} variant="gray">
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Deliveries() {
  const [page, setPage] = useState<number>(1);
  const limit = ROWS_PER_PAGE;
  const [search, setSearch] = useState<string>("");
  const [filters, setFilters] = useState<AudienceListFilters>({});
  const [sort, setSort] = useState<AudienceSort>({
    key: "updatedAt",
    direction: -1,
  });
  const { data: organizationData } = useCurrentOrganization();
  const audiencesQuery = useAudiencesContent({
    page,
    limit,
    search,
    filters,
    sort,
  });
  const taxonomyOptionsQ = useTaxonomyOptions();
  const createdByOptionsQ = useCreatedByOptions();

  const items: Audience[] = useMemo(
    () => audiencesQuery.data?.items ?? [],
    [audiencesQuery.data?.items]
  );
  const totalCount = audiencesQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  const rows: AudienceRow[] = useMemo(
    () => items.map(mapAudienceToCardProps),
    [items]
  );

  const [openRow, setOpenRow] = useState<number | null>(null);

  useEffect(() => {
    setPage(1);
    setOpenRow(null);
  }, [filters, sort, search]);

  useEffect(() => {
    setOpenRow(null);
  }, [page]);

  const chips = useMemo(() => {
    const result: {
      key: keyof AudienceListFilters;
      value: string;
      label: string;
      source: string;
    }[] = [];
    (filters.taxonomyIds ?? []).forEach((v) => {
      const label =
        taxonomyOptionsQ.options.find((o) => o.value === v)?.label ?? v;
      result.push({ key: "taxonomyIds", value: v, label, source: "Taxonomy" });
    });
    (filters.createdBy ?? []).forEach((v) => {
      const label =
        createdByOptionsQ.data?.find((o) => o.value === v)?.label ?? v;
      result.push({ key: "createdBy", value: v, label, source: "Created By" });
    });
    (filters.statuses ?? []).forEach((v) => {
      const label = STATUS_OPTIONS.find((o) => o.value === v)?.label ?? v;
      result.push({ key: "statuses", value: v, label, source: "Status" });
    });
    (filters.tags ?? []).forEach((v) => {
      result.push({ key: "tags", value: v, label: v, source: "Tag" });
    });
    const fieldLabelByKey = new Map<string, string>();
    organizationData?.organization?.audienceDeliveryFields?.forEach((f) => {
      const k = f.label.toLowerCase().replace(/\s+/g, "_");
      fieldLabelByKey.set(k, f.label);
    });
    Object.entries(filters.customFields ?? {}).forEach(([k, v]) => {
      if (v) {
        const src = fieldLabelByKey.get(k) ?? "Custom Field";
        result.push({
          key: "customFields",
          value: k,
          label: String(v),
          source: src,
        });
      }
    });
    return result;
  }, [
    filters,
    taxonomyOptionsQ.options,
    createdByOptionsQ.data,
    organizationData?.organization?.audienceDeliveryFields,
  ]);

  function removeChip(key: keyof AudienceListFilters, value: string) {
    setFilters((prev) => {
      const next = { ...prev };
      const current = (next as any)[key];
      if (Array.isArray(current)) {
        const arr = (current as string[]).filter((v: string) => v !== value);
        if (arr.length === 0) {
          delete (next as any)[key];
        } else {
          (next as any)[key] = arr;
        }
      } else if (key === "customFields") {
        const map = { ...(next.customFields ?? {}) };
        delete map[value];
        if (Object.keys(map).length === 0) {
          delete (next as any).customFields;
        } else {
          (next as any).customFields = map;
        }
      }
      return next;
    });
  }

  async function handleDownloadAsCSV() {
    try {
      await downloadAudiencesCsv({
        filters,
        search,
        sort,
        audienceDeliveryFields:
          organizationData?.organization?.audienceDeliveryFields,
        organizationName: organizationData?.organization?.name,
      });
      toast.success("CSV download started");
    } catch (_err) {
      toast.error("Failed to generate CSV. Please try again.");
    }
  }

  const columns: Column<AudienceRow>[] = [
    {
      key: "name",
      label: "Audience",
      sortable: true,
      render: (_value, _formatted, row) =>
        row.link ? (
          <Link
            to={row.link}
            className="text-neutral-900 font-semibold hover:underline"
          >
            {row.name}
          </Link>
        ) : (
          <span className="text-neutral-900 font-semibold">{row.name}</span>
        ),
    },
    {
      key: "createdByEmail",
      label: "Author",
      sortable: false,
      render: (_value, _formatted, row) => (
        <span className="text-sm text-neutral-700">{row.createdByEmail}</span>
      ),
    },
    {
      key: "segmentDisplay",
      label: "ID",
      sortable: false,
      render: (_value, _formatted, row) =>
        row.segmentDisplay ? (
          <span className="text-xs text-neutral-700 whitespace-pre-wrap break-words">
            {row.segmentDisplay}
          </span>
        ) : (
          <span className="text-neutral-300">—</span>
        ),
    },
    {
      key: "status",
      label: "Status",
      sortable: false,
      render: (_value, _formatted, row) => (
        <StatusBadge intent={audienceDeliveryStatusToIntent(row.status)}>
          {row.status ?? "-"}
        </StatusBadge>
      ),
    },
    {
      key: "updatedAt",
      label: "Updated",
      sortable: true,
    },
    {
      key: "country",
      label: "Country",
      sortable: false,
    },
    {
      key: "estimatedSize",
      label: "Est. Size",
      sortable: false,
      render: (_value, _formatted, row) =>
        row.estimatedSizes.length > 0 ? (
          <div className="flex flex-col text-xs">
            {row.estimatedSizes.map((line, idx) => (
              <span key={idx}>{line}</span>
            ))}
          </div>
        ) : (
          <span className="text-neutral-300">—</span>
        ),
    },
  ];

  const header = (
    <div className="flex items-center justify-between w-full gap-4">
      <h2 className="text-h5 sb flex flex-row items-center gap-2">
        <Users />
        Audiences
      </h2>
      <div className="flex flex-row items-center gap-2 min-w-0">
        <div className="w-[280px] max-w-[40vw]">
          <SearchInput
            placeholder="Search audiences..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch("")}
          />
        </div>
        <SimpleTooltip value="Download CSV" side="bottom">
          <Button
            variant="outline"
            className="flex items-center gap-2"
            onClick={handleDownloadAsCSV}
            title="Download CSV"
            aria-label="Download CSV"
          >
            <Download size={16} />
            <span className="hidden sm:inline">Download CSV</span>
          </Button>
        </SimpleTooltip>
      </div>
    </div>
  );

  const footer = totalPages > 1 && (
    <SimplePagination
      totalPages={totalPages}
      currentPage={page}
      onPageChange={(newPage) => setPage(newPage)}
    />
  );

  return (
    <ListViewPageLayout header={header} footer={footer || undefined}>
      <div
        className="my-4 px-4 flex items-center gap-2 flex-wrap"
        style={{ minHeight: "40px" }}
      >
        <AudienceSortPopover
          trigger={
            <Button
              variant="ghost"
              className="rounded-lg h-8 w-8 p-0 grid place-items-center hover:bg-royal/90 hover:text-white text-royal"
              title="Sort"
              aria-label="Sort"
            >
              <ArrowUpDown size={16} />
            </Button>
          }
          value={sort}
          onChange={setSort}
        />
        <AudienceFiltersPopover
          trigger={
            <Button className="rounded-lg h-8 px-3 py-0 bg-royal hover:bg-royal/90 text-white flex items-center gap-1.5 text-sm">
              <span>Filter</span>
              <Plus size={14} />
            </Button>
          }
          value={filters}
          onChange={(v) => setFilters(v ?? {})}
          statusOptions={STATUS_OPTIONS.filter((o) => o.value)}
        />
        {chips.map((chip, idx) => (
          <SimpleTooltip
            key={`${chip.key}-${chip.value}-${idx}`}
            value={chip.source}
            side="bottom"
          >
            <span className="inline-flex items-center gap-2 h-8 px-3 rounded-lg bg-royal/10 text-royal text-sm">
              <span className="font-semibold">{chip.label}</span>
              <button
                type="button"
                aria-label={`Remove ${chip.label}`}
                className="text-royal hover:text-royal/80"
                onClick={() => removeChip(chip.key, chip.value)}
              >
                <X size={16} />
              </button>
            </span>
          </SimpleTooltip>
        ))}
      </div>
      <SimpleTable<AudienceRow>
        headerClassName="sticky top-[54px] z-10"
        columns={columns}
        data={rows}
        loading={audiencesQuery.isLoading}
        error={
          audiencesQuery.isError
            ? "We couldn't load audiences. Please try again."
            : undefined
        }
        emptyMessage="No audiences found. Try adjusting filters or your search terms."
        sortedBy={{
          key: sort.key,
          direction: sort.direction === 1 ? "asc" : "desc",
        }}
        onSortedByChange={(s) => {
          if (s.key !== "name" && s.key !== "updatedAt") return;
          setSort({
            key: s.key,
            direction: s.direction === "asc" ? 1 : -1,
          });
        }}
        rowDetailsConfig={{ render: renderAudienceDetails }}
        rowDetailsOpen={openRow}
        onRowDetailsOpenChange={(idx, open) => setOpenRow(open ? idx : null)}
      />
    </ListViewPageLayout>
  );
}
