import { useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import { GitCompare, Loader2, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

import ListViewPageLayout from "@/components/ListViewPageLayout";
import { SearchInput } from "@/components/SearchInput";
import Select from "@/components/Select";
import SimpleTooltip from "@/components/SimpleTooltip";
import { StatusBadge } from "@/components/StatusBadge";
import Button from "@/components/ui/ShadcnButton";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { API } from "@/lib/services/api";
import {
  contextualSimilarityDeliveryStatusToIntent,
  contextualSimilarityModelStatusToIntent,
} from "@/lib/statusIntentMaps";
import type { ContextualSimilarityModel } from "@/models/ContextualSimilarityModel";

import { CreateSimilarUrlsModal } from "./CreateSimilarUrlsModal";
// import { ContextualSimilarityDeliveryModal } from "./contextual-similarity/ContextualSimilarityDeliveryModal";

dayjs.extend(RelativeTime);

type SortKey = "name" | "status" | "delivery" | "updatedAt";
type SortDirection = "asc" | "desc";

/** Sort order: earlier = earlier in pipeline (new + legacy strings). */
const MODEL_STATUS_ORDER: Record<string, number> = {
  draft: 0,
  submitted: 1,
  "submitted for processing": 1.1,
  processing: 2,
  "submitted for delivery": 3,
  processed: 4,
  error: 6,
  invalid: 6,
  size_low: 6,
  archived: 7,
  deleted: 8,
};

/**
 * Delivery sort order (lower is earlier):
 * empty/unknown (1) → approved (2) → processing (3) → processed (4)
 */
const DELIVERY_STATUS_ORDER: Record<string, number> = {
  "": 1,
  approved: 2,
  processing: 3,
  processed: 4,
};

function matchesModelStatusFilter(
  itemStatus: string | undefined,
  filter: string
): boolean {
  if (!filter) return true;
  const s = (itemStatus ?? "").trim().toLowerCase();
  const f = filter.trim().toLowerCase();
  if (s === f) return true;
  if (f === "submitted" && s === "submitted for processing") return true;
  if (f === "error" && (s === "error" || s === "invalid" || s === "size_low")) {
    return true;
  }
  return false;
}

const MODEL_STATUS_OPTIONS = [
  { label: "All", value: "" },
  { label: "submitted", value: "submitted" },
  { label: "processing", value: "processing" },
  { label: "processed", value: "processed" },
  { label: "error", value: "error" },
] as const;

const DELIVERY_STATUS_OPTIONS = [
  { label: "All", value: "" },
  { label: "approved", value: "approved" },
  { label: "processing", value: "processing" },
  { label: "processed", value: "processed" },
] as const;

function getCreatedByLabel(model: ContextualSimilarityModel): string {
  const createdBy = model.createdBy;
  if (!createdBy) return "—";
  if (typeof createdBy === "string") return createdBy;
  return createdBy.email || createdBy.name || "—";
}

function getUpdatedAt(model: ContextualSimilarityModel): string | null {
  return model.updatedAt ?? null;
}

export function ContextualSimilarityPage({ initialCreateOpen = false }: { initialCreateOpen?: boolean }) {
  const queryClient = useQueryClient();
  const confirm = useConfirmDialog();
  const [createModalOpen, setCreateModalOpen] = useState(initialCreateOpen);
  const [search, setSearch] = useState("");
  const [modelStatusFilter, setModelStatusFilter] = useState("");
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState("");
  const [createdByFilter, setCreatedByFilter] = useState("");
  const [sortState, setSortState] = useState<{
    key: SortKey;
    direction: SortDirection;
  } | null>({ key: "updatedAt", direction: "desc" });
  /* List-view deliver flow (temporary): gated off for release.
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [deliveryModelId, setDeliveryModelId] = useState<string | null>(null);
  const [deliveryForm, setDeliveryForm] =
    useState<ContextualSimilarityDetailForm | null>(null);
  */
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const {
    data: models,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["contextualSimilarityModels"],
    queryFn: async () => {
      const list = await API.listContextualSimilarityModels();
      return list.filter((m) => m.status !== "deleted");
    },
  });

  const items = useMemo(() => models ?? [], [models]);
  const createdByOptions = useMemo(() => {
    const creators = Array.from(
      new Set(items.map((m) => getCreatedByLabel(m)).filter((v) => v !== "—"))
    ).sort((a, b) => a.localeCompare(b));
    return [
      { label: "All", value: "" },
      ...creators.map((c) => ({ label: c, value: c })),
    ];
  }, [items]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = items.filter((item) => {
      const byName = (item.name ?? "").toLowerCase().includes(q);
      const byModelStatus = matchesModelStatusFilter(
        item.status,
        modelStatusFilter
      );
      const deliveryStatus = (item.statsocialDelivery?.status ?? "").trim();
      const byDeliveryStatus =
        !deliveryStatusFilter || deliveryStatus === deliveryStatusFilter;
      const byCreatedBy =
        !createdByFilter || getCreatedByLabel(item) === createdByFilter;
      return byName && byModelStatus && byDeliveryStatus && byCreatedBy;
    });

    const effectiveSort = sortState ?? {
      key: "updatedAt" as const,
      direction: "desc" as const,
    };
    const dir = effectiveSort.direction === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const aName = a.name ?? "";
      const bName = b.name ?? "";
      if (effectiveSort.key === "name") return aName.localeCompare(bName) * dir;
      if (effectiveSort.key === "status") {
        const aKey = (a.status ?? "").trim().toLowerCase();
        const bKey = (b.status ?? "").trim().toLowerCase();
        const orderDiff =
          (MODEL_STATUS_ORDER[aKey] ?? 999) - (MODEL_STATUS_ORDER[bKey] ?? 999);
        if (orderDiff !== 0) return orderDiff * dir;
        return aName.localeCompare(bName) * dir;
      }
      if (effectiveSort.key === "delivery") {
        const aKey = (a.statsocialDelivery?.status ?? "").trim().toLowerCase();
        const bKey = (b.statsocialDelivery?.status ?? "").trim().toLowerCase();
        const orderDiff =
          (DELIVERY_STATUS_ORDER[aKey] ?? 4) -
          (DELIVERY_STATUS_ORDER[bKey] ?? 4);
        if (orderDiff !== 0) return orderDiff * dir;
        return a.name.localeCompare(b.name) * dir;
      }
      const aTs = dayjs(getUpdatedAt(a)).valueOf();
      const bTs = dayjs(getUpdatedAt(b)).valueOf();
      return (aTs - bTs) * dir;
    });
  }, [
    items,
    search,
    modelStatusFilter,
    deliveryStatusFilter,
    createdByFilter,
    sortState,
  ]);

  const openCreateModal = () => setCreateModalOpen(true);
  const handleSortClick = (key: SortKey) => {
    setSortState((prev) => {
      if (!prev || prev.key !== key) {
        return { key, direction: "desc" };
      }
      if (prev.direction === "desc") {
        return { key, direction: "asc" };
      }
      return null;
    });
  };

  const sortIndicator = (key: SortKey) => {
    if (!sortState || sortState.key !== key) return "↕";
    return sortState.direction === "asc" ? "↑" : "↓";
  };

  /* const openDeliverModal = (item: ContextualSimilarityModel) => {
    const rowId = item.id ?? item._id;
    if (!rowId) return;
    setDeliveryModelId(rowId);
    setDeliveryForm(
      contextualSimilarityModelToDetailForm(item, CATEGORY_OPTIONS)
    );
    setDeliveryOpen(true);
  }; */

  const handleDelete = (item: ContextualSimilarityModel) => {
    const rowId = item.id ?? item._id;
    if (!rowId) return;
    confirm({
      title: "Delete model",
      description:
        "This marks the model as deleted and removes it from this list. Continue?",
      confirmLabel: "Delete",
      confirmPreset: "error",
      onConfirm: async () => {
        try {
          setDeletingId(rowId);
          await API.updateContextualSimilarityModel(rowId, {
            status: "deleted",
          });
          await queryClient.invalidateQueries({
            queryKey: ["contextualSimilarityModels"],
          });
          toast.success("Model deleted");
        } catch (e) {
          // eslint-disable-next-line no-console
          console.error("Failed to delete contextual similarity model", e);
          toast.error("Could not delete model.");
        } finally {
          setDeletingId(null);
        }
      },
    });
  };

  return (
    <ListViewPageLayout
      header={
        <div className="flex flex-row items-center gap-4 w-full">
          <Link
            to="/contextual-similarity"
            className="text-h5 sb flex flex-row items-center gap-2 hover:text-royal-100 transition-colors no-underline"
          >
            <GitCompare />
            Contextual Similarity
          </Link>
          <div className="flex-1 flex flex-row justify-end">
            <Button variant="default" onClick={openCreateModal}>
              New Contextual Similarity Model
            </Button>
          </div>
        </div>
      }
    >
      <div className="p-6 space-y-6">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="contextual-similarity-list-search"
              className="text-xs font-medium text-gray-600"
            >
              Find Models
            </label>
            <SearchInput
              placeholder="Search by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600">
              Filter by Model Status
            </label>
            <Select
              options={[...MODEL_STATUS_OPTIONS]}
              value={
                MODEL_STATUS_OPTIONS.find(
                  (o) => o.value === modelStatusFilter
                ) ?? MODEL_STATUS_OPTIONS[0]
              }
              onChange={(opt: { value: string }) =>
                setModelStatusFilter(opt.value)
              }
              placeholder="Filter by model status"
              className="border border-neutral-200 !rounded-md text-sm"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600">
              Filter by Delivery Status
            </label>
            <Select
              options={[...DELIVERY_STATUS_OPTIONS]}
              value={
                DELIVERY_STATUS_OPTIONS.find(
                  (o) => o.value === deliveryStatusFilter
                ) ?? DELIVERY_STATUS_OPTIONS[0]
              }
              onChange={(opt: { value: string }) =>
                setDeliveryStatusFilter(opt.value)
              }
              placeholder="Filter by delivery status"
              className="border border-neutral-200 !rounded-md text-sm"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600">
              Filter by Creator
            </label>
            <Select
              options={createdByOptions}
              value={
                createdByOptions.find((o) => o.value === createdByFilter) ??
                createdByOptions[0]
              }
              onChange={(opt: { value: string }) =>
                setCreatedByFilter(opt.value)
              }
              placeholder="Filter by creator"
              className="border border-neutral-200 !rounded-md text-sm"
            />
          </div>
        </div>

        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="h-10 w-10 animate-spin text-royal" />
          </div>
        )}

        {isError && (
          <div className="text-sm text-neutral-400">
            Could not load models. Please try again later.
          </div>
        )}

        {!isLoading && !isError && (
          <div className="bg-white border rounded-xl overflow-x-auto">
            <table className="w-full min-w-[980px] text-sm">
              <thead className="border-b">
                <tr className="text-left text-neutral-200">
                  <th className="px-4 py-3">
                    <button
                      className="inline-flex items-center gap-1"
                      onClick={() => handleSortClick("name")}
                    >
                      Name{" "}
                      <span className="text-xs">{sortIndicator("name")}</span>
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      className="inline-flex items-center gap-1"
                      onClick={() => handleSortClick("status")}
                    >
                      Model{" "}
                      <span className="text-xs">{sortIndicator("status")}</span>
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      className="inline-flex items-center gap-1"
                      onClick={() => handleSortClick("delivery")}
                    >
                      Delivery{" "}
                      <span className="text-xs">
                        {sortIndicator("delivery")}
                      </span>
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      className="inline-flex items-center gap-1"
                      onClick={() => handleSortClick("updatedAt")}
                    >
                      Updated
                      <span className="text-xs">
                        {sortIndicator("updatedAt")}
                      </span>
                    </button>
                  </th>
                  <th className="px-4 py-3">Created By</th>
                  <th className="px-4 py-3 text-right"></th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-sm text-neutral-400 text-center"
                    >
                      No models found.
                    </td>
                  </tr>
                ) : (
                  rows.map((item) => {
                    const rowId = item.id ?? item._id ?? "";
                    const updatedAt = getUpdatedAt(item);
                    const deliveryStatus = (
                      item.statsocialDelivery?.status ?? ""
                    ).trim();
                    const isDeleted = item.status === "deleted";

                    return (
                      <tr
                        key={rowId}
                        className="border-b last:border-b-0 hover:bg-gray-50"
                      >
                        <td className="px-4 py-3">
                          <Link
                            to={`/contextual-similarity/${rowId}`}
                            className="font-medium text-neutral-100 hover:underline"
                          >
                            {item.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          {item.status?.trim() ? (
                            <StatusBadge
                              intent={contextualSimilarityModelStatusToIntent(
                                item.status
                              )}
                            >
                              {item.status}
                            </StatusBadge>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          {deliveryStatus ? (
                            <StatusBadge
                              intent={contextualSimilarityDeliveryStatusToIntent(
                                deliveryStatus
                              )}
                            >
                              {deliveryStatus}
                            </StatusBadge>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          {updatedAt ? dayjs(updatedAt).fromNow() : "—"}
                        </td>
                        <td className="px-4 py-3">{getCreatedByLabel(item)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            {/*
                            <SimpleTooltip value="Deliver">
                              <span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={
                                    !(item.status === "processed" &&
                                      !deliveryStatus &&
                                      !item.statsocialDelivery
                                        ?.deliveryDetails) || isDeleted
                                  }
                                  onClick={() => openDeliverModal(item)}
                                  aria-label="Deliver"
                                  title="Deliver"
                                  className="h-9 w-9 rounded-full border-0 p-0"
                                >
                                  <PackageCheck size={18} />
                                </Button>
                              </span>
                            </SimpleTooltip>
                            */}
                            <SimpleTooltip value="Delete">
                              <span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={isDeleted || deletingId === rowId}
                                  onClick={() => handleDelete(item)}
                                  aria-label="Delete"
                                  title="Delete"
                                  className="h-9 w-9 rounded-full border-0 p-0"
                                >
                                  <Trash2 size={18} />
                                </Button>
                              </span>
                            </SimpleTooltip>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        <CreateSimilarUrlsModal
          open={createModalOpen}
          onOpenChange={setCreateModalOpen}
        />
        {/* {deliveryModelId && deliveryForm && (
          <ContextualSimilarityDeliveryModal
            modelId={deliveryModelId}
            open={deliveryOpen}
            onOpenChange={(next) => {
              setDeliveryOpen(next);
              if (!next) {
                queryClient.invalidateQueries({
                  queryKey: ["contextualSimilarityModels"],
                });
              }
            }}
            form={deliveryForm}
            setForm={setDeliveryForm}
          />
        )} */}
      </div>
    </ListViewPageLayout>
  );
}
