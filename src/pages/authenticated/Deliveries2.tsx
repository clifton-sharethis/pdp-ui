import { useEffect, useMemo, useState, Component, type ReactNode } from "react";
import type { ErrorInfo } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { API } from "@/lib/services/api";
import { useTaxonomiesQuery } from "@/queries/taxonomy";
import { Taxonomy } from "@/models/Taxonomy";
import Navbar from "@/components/Navbar";
import { SearchInput } from "@/components/SearchInput";
import Button from "@/components/ui/ShadcnButton";
import {
  AlertCircle,
  ArrowUpDown,
  Download,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import SimplePagination from "@/components/SimplePagination";
import { ROWS_PER_PAGE } from "@/hooks/useCrudQuery";
import AudienceDeliveryCard, {
  AudienceDeliveryCardProps,
} from "@/components/AudienceDeliveryCard";
import AudienceFiltersPopover, {
  AudienceListFilters,
} from "@/components/AudienceFiltersPopover";
import AudienceSortPopover, {
  AudienceSort,
} from "@/components/AudienceSortPopover";
import SimpleTooltip from "@/components/SimpleTooltip";
import dayjs from "dayjs";
import { Audience } from "@/models/Audience";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import { decamelize } from "humps";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { exportToCSV } from "@/lib/csv-export";
import { toast } from "sonner";

type Option = { label: string; value: string };

// Static filter maps/constants
export const STATUS_OPTIONS: ReadonlyArray<Option> = [
  { label: "All", value: "" },
  { label: "Approved", value: "approved" },
  { label: "Processed", value: "processed" },
  { label: "Archived", value: "archived" },
  { label: "Deleted", value: "deleted" },
] as const;

// Helpers
function mapStringsToOptions(values: string[] = []): Option[] {
  return values.map((v) => ({ label: v, value: v }));
}

function mapTaxonomiesToOptions(values: Taxonomy[] = []): Option[] {
  return values.map((t) => ({ label: t.name, value: t._id }));
}

// Dedicated query methods for filters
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

// Dedicated query method for main content (paginated)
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

// Projection fields used by both cards and CSV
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

  // Pagination if provided
  if (page !== undefined && limit !== undefined) {
    params.limit = limit;
    params.skip = (page - 1) * limit;
  }

  // Custom fields (free-form)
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
  // Build "Segment ID" display from destinations list
  const segmentDisplay = audience?.destinations
    ?.map(
      (d: any) => `${d?.name ?? ""}: ${d?.externalId ?? d?.external_id ?? ""}`
    )
    .join(", ");

  const isTaxonomy = Boolean(audience?.apa?.taxonomy?._id);
  const typeLabel = isTaxonomy ? "Taxonomy" : "Custom";

  // Estimated sizes: match destinationSizes keys to destination slugs (robust matching)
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
          normalize(dest?.slug) === normalize(key) || // slug vs key
          normalize(dest?.name) === normalize(key) // name vs key as fallback
      );
      const displayName = matched?.name ?? key;
      return `${displayName}: ${formatHumanReadableNumber(value)}`;
    });
  })();

  const link = audience?.apa?.conversationDeleted
  ? undefined
  : isTaxonomy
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

  // CSV config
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

  // Dynamic custom fields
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

class CardErrorBoundary extends Component<
  { audienceId?: string; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { audienceId?: string; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Intentionally no-op. We only need a per-card fallback UI.
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm"
        >
          <div className="font-semibold">Unable to display this audience.</div>
          <div>ID: {String(this.props.audienceId ?? "unknown")}</div>
        </div>
      );
    }
    return this.props.children;
  }
}

function BrokenAudiencePlaceholder({ audienceId }: { audienceId?: string }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm"
    >
      <div className="font-semibold">Unable to display this audience.</div>
      <div>ID: {String(audienceId ?? "unknown")}</div>
    </div>
  );
}

export default function Deliveries2() {
  const [page, setPage] = useState<number>(1);
  const limit = ROWS_PER_PAGE;
  const [search, setSearch] = useState<string>("");
  const [filters, setFilters] = useState<AudienceListFilters>({});
  const [sort, setSort] = useState<AudienceSort>({
    key: "updatedAt",
    direction: -1, // new first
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

  const items: Audience[] = audiencesQuery.data?.items ?? [];
  const totalCount = audiencesQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  const cardEntries = items.map((audience) => {
    const audienceId =
      (audience as any)?._id ?? (audience as any)?.id ?? undefined;
    try {
      const props = mapAudienceToCardProps(audience);
      return {
        kind: "ok" as const,
        audienceId: props.id ?? audienceId,
        props,
      };
    } catch (_err) {
      return {
        kind: "error" as const,
        audienceId,
      };
    }
  });

  useEffect(() => {
    setPage(1);
  }, [filters, sort]);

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
    // Custom fields chips (value is the typed input, tooltip shows field label)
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
          value: k, // used for removal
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
  return (
    <>
      <Navbar className="sticky top-0 left-0 z-30">
        <div className="flex items-center justify-between w-full gap-4">
          <h2 className="text-h5 sb flex flex-row items-center gap-2">
            Audiences (New UI)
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
      </Navbar>
      <div className="mx-4 my-2">
        <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-3 py-2 pb-0">
          <div
            className="flex items-center gap-2 flex-wrap"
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
          <div className="mt-2 lg:mt-0">
            {totalPages > 1 && (
              <SimplePagination
                totalPages={totalPages}
                currentPage={page}
                onPageChange={(newPage) => setPage(newPage)}
              />
            )}
          </div>
        </div>
      </div>
      <div className="px-4 py-3 pt-0 space-y-3">
        {audiencesQuery.isLoading && (
          <div className="flex items-center justify-center min-h-[220px]">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="animate-spin" size={28} />
              <div className="text-base font-medium">Loading audiences</div>
            </div>
          </div>
        )}
        {audiencesQuery.isError && (
          <div className="flex items-center justify-center min-h-[220px]">
            <div className="flex flex-col items-center gap-3">
              <AlertCircle size={28} />
              <div className="text-base font-semibold">
                We couldn’t load audiences
              </div>
              <div className="text-sm">Please try again in a moment.</div>
              <Button
                variant="outline"
                className="mt-1"
                onClick={() => audiencesQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          </div>
        )}
        {!audiencesQuery.isLoading &&
          !audiencesQuery.isError &&
          items.length === 0 && (
            <div className="flex items-center justify-center min-h-[220px]">
              <div className="flex flex-col items-center gap-2">
                <div className="text-base font-semibold">
                  No audiences found
                </div>
                <div className="text-sm text-center">
                  Try adjusting filters or your search terms.
                </div>
              </div>
            </div>
          )}
        {!audiencesQuery.isLoading &&
          !audiencesQuery.isError &&
          items.length > 0 &&
          cardEntries.map((entry, idx) => {
            if (entry.kind === "error") {
              return (
                <BrokenAudiencePlaceholder
                  key={`broken-${entry.audienceId ?? idx}`}
                  audienceId={entry.audienceId}
                />
              );
            }
            const card = entry.props;
            return (
              <CardErrorBoundary
                key={card.id ?? card.name ?? idx}
                audienceId={entry.audienceId ?? card.id}
              >
                <AudienceDeliveryCard {...card} />
              </CardErrorBoundary>
            );
          })}
      </div>
    </>
  );
}
