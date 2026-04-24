import { useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import { Link2, Loader2, PackageCheck, Trash2 } from "lucide-react";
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
import { contextualSimilarityStatusToIntent } from "@/lib/statusIntentMaps";
import {
  contextualSimilarityModelToDetailForm,
  type ContextualSimilarityDetailForm,
  type ContextualSimilarityModel,
} from "@/models/ContextualSimilarityModel";

import { CreateSimilarUrlsModal } from "./CreateSimilarUrlsModal";
import { ContextualSimilarityDeliveryModal } from "./contextual-similarity/ContextualSimilarityDeliveryModal";

dayjs.extend(RelativeTime);

const CATEGORY_OPTIONS = [
  { label: "Online Media Measurement", value: "online_media_measurement" },
];

type SortKey = "name" | "status" | "updatedAt";
type SortDirection = "asc" | "desc";

const STATUS_ORDER: Record<string, number> = {
  draft: 1,
  "submitted for processing": 2,
  processing: 3,
  processed: 4,
  "submitted for delivery": 5,
  delivered: 6,
  invalid: 7,
  size_low: 8,
  archived: 9,
  deleted: 10,
};

function getCreatedByLabel(model: ContextualSimilarityModel): string {
  const createdBy = (
    model as ContextualSimilarityModel & { createdBy?: unknown }
  ).createdBy;
  if (!createdBy) return "—";
  if (typeof createdBy === "string") return createdBy;
  if (typeof createdBy === "object") {
    const maybe = createdBy as { email?: string; name?: string };
    return maybe.email || maybe.name || "—";
  }
  return "—";
}

function getUpdatedAt(model: ContextualSimilarityModel): string | null {
  const value = (model as ContextualSimilarityModel & { updatedAt?: string })
    .updatedAt;
  if (!value) return null;
  return value;
}

export function ContextualSimilarityPage({ initialCreateOpen = false }: { initialCreateOpen?: boolean }) {
  const queryClient = useQueryClient();
  const confirm = useConfirmDialog();
  const [createModalOpen, setCreateModalOpen] = useState(initialCreateOpen);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [createdByFilter, setCreatedByFilter] = useState("");
  const [sortState, setSortState] = useState<{
    key: SortKey;
    direction: SortDirection;
  } | null>({ key: "updatedAt", direction: "desc" });
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [deliveryModelId, setDeliveryModelId] = useState<string | null>(null);
  const [deliveryForm, setDeliveryForm] =
    useState<ContextualSimilarityDetailForm | null>(null);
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
  const statusOptions = useMemo(() => {
    const statuses = Array.from(
      new Set(items.map((m) => m.status).filter(Boolean))
    );
    statuses.sort(
      (a, b) => (STATUS_ORDER[a] ?? 999) - (STATUS_ORDER[b] ?? 999)
    );
    return [
      { label: "All", value: "" },
      ...statuses.map((s) => ({ label: s, value: s })),
    ];
  }, [items]);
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
      const byName = item.name.toLowerCase().includes(q);
      const byStatus = !statusFilter || item.status === statusFilter;
      const byCreatedBy =
        !createdByFilter || getCreatedByLabel(item) === createdByFilter;
      return byName && byStatus && byCreatedBy;
    });

    const effectiveSort = sortState ?? {
      key: "updatedAt" as const,
      direction: "desc" as const,
    };
    const dir = effectiveSort.direction === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (effectiveSort.key === "name")
        return a.name.localeCompare(b.name) * dir;
      if (effectiveSort.key === "status") {
        const orderDiff =
          (STATUS_ORDER[a.status] ?? 999) - (STATUS_ORDER[b.status] ?? 999);
        if (orderDiff !== 0) return orderDiff * dir;
        return a.name.localeCompare(b.name) * dir;
      }
      const aTs = dayjs(getUpdatedAt(a)).valueOf();
      const bTs = dayjs(getUpdatedAt(b)).valueOf();
      return (aTs - bTs) * dir;
    });
  }, [items, search, statusFilter, createdByFilter, sortState]);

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

  const openDeliverModal = (item: ContextualSimilarityModel) => {
    const rowId = item.id ?? item._id;
    if (!rowId) return;
    setDeliveryModelId(rowId);
    setDeliveryForm(
      contextualSimilarityModelToDetailForm(item, CATEGORY_OPTIONS)
    );
    setDeliveryOpen(true);
  };

  const handleDelete = (item: ContextualSimilarityModel) => {
    const rowId = item.id ?? item._id;
    if (!rowId) return;
    confirm({
      title: "Delete Similar URL model",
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
            <Link2 />
            Contextual Similarity
          </Link>
          <div className="flex-1 flex flex-row justify-end">
            <Button variant="default" onClick={openCreateModal}>
              Create Similar URLs
            </Button>
          </div>
        </div>
      }
    >
      <div className="p-6 space-y-6">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600 invisible">
              Search by Name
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
              Filter by Status
            </label>
            <Select
              options={statusOptions}
              value={
                statusOptions.find((o) => o.value === statusFilter) ??
                statusOptions[0]
              }
              onChange={(opt: { value: string }) => setStatusFilter(opt.value)}
              placeholder="Filter by status"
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
            <table className="w-full min-w-[900px] text-sm">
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
                      Status{" "}
                      <span className="text-xs">{sortIndicator("status")}</span>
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
                      colSpan={5}
                      className="px-4 py-8 text-sm text-neutral-400 text-center"
                    >
                      No models found.
                    </td>
                  </tr>
                ) : (
                  rows.map((item) => {
                    const rowId = item.id ?? item._id ?? "";
                    const updatedAt = getUpdatedAt(item);
                    const canDeliver = item.status === "processed";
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
                          <StatusBadge
                            intent={contextualSimilarityStatusToIntent(
                              item.status
                            )}
                          >
                            {item.status || "—"}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3">
                          {updatedAt ? dayjs(updatedAt).fromNow() : "—"}
                        </td>
                        <td className="px-4 py-3">{getCreatedByLabel(item)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <SimpleTooltip value="Deliver">
                              <span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={!canDeliver || isDeleted}
                                  onClick={() => openDeliverModal(item)}
                                  aria-label="Deliver"
                                  title="Deliver"
                                  className="h-9 w-9 rounded-full border-0 p-0"
                                >
                                  <PackageCheck size={18} />
                                </Button>
                              </span>
                            </SimpleTooltip>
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
        {deliveryModelId && deliveryForm && (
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
        )}
      </div>
    </ListViewPageLayout>
  );
}
