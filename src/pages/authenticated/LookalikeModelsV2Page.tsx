import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import { Plus, Trash2, UsersRound } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";

import ListViewPageLayout from "@/components/ListViewPageLayout";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, { type Column, type RowAction } from "@/components/SimpleTable";
import { SimpleTabs } from "@/components/SimpleTabs";
import { StatusBadge } from "@/components/StatusBadge";
import Button from "@/components/ui/ShadcnButton";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import useCrudQuery from "@/hooks/useCrudQuery";
import { API } from "@/lib/services/api";
import {
  lookalikeModelV2StatusToIntent,
  datasetStatusToIntent,
} from "@/lib/statusIntentMaps";
import type {
  LookalikeModelV2,
  LookalikeModelBatch,
  LookalikeModelDeliveryV2,
} from "@/models/LookalikeModelV2";

import { CreateBatchModal } from "./lookalike-models-v2/CreateBatchModal";
import { CreateModelModal } from "./lookalike-models-v2/CreateModelModal";

dayjs.extend(RelativeTime);

type TabValue = "models" | "batches" | "deliveries";

const TAB_OPTIONS = [
  { label: "Lookalike Models", value: "models" as const },
  { label: "Batch Processes", value: "batches" as const },
  { label: "One Time Deliveries", value: "deliveries" as const },
];

function formatDate(value?: string) {
  if (!value) return "—";
  const d = dayjs(value);
  return d.isValid() ? d.format("MMM D, YYYY") : "—";
}

function ModelsTab({ onDelete, fromTab, initialPage, onPageChange }: { onDelete?: () => void; fromTab: TabValue; initialPage: number; onPageChange: (p: number) => void }) {
  const queryClient = useQueryClient();
  const confirm = useConfirmDialog();
  const navigate = useNavigate();

  const { query, page, setPage } = useCrudQuery<LookalikeModelV2>(
    "lookalike_models",
    { sortBy: { key: "createdAt", direction: "desc" }, page: initialPage },
    { keyPrefix: ["lookalike-models-v2"] }
  );
  const data = query.data?.items;
  const totalPages = query.data?.numPages ?? 1;

  const deleteMutation = useMutation({
    mutationFn: (id: string) => API.deleteLookalikeModelV2(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["lookalike-models-v2"] });
      toast.success("Model deleted.");
      onDelete?.();
    },
    onError: (err: Error) =>
      toast.error(err.message || "Failed to delete model."),
  });

  const actions: RowAction<LookalikeModelV2>[] = [
    {
      id: "delete",
      icon: <Trash2 size={16} />,
      tooltip: "Delete model",
      hidden: (row) => row.category !== "Single Seed Data",
    },
  ];

  const columns: Column<LookalikeModelV2>[] = [
    { key: "name", label: "Name" },
    { key: "category", label: "Category" },
    {
      key: "status",
      label: "Status",
      render: (value) => (
        <StatusBadge intent={lookalikeModelV2StatusToIntent(String(value ?? ""))}>
          {String(value ?? "—")}
        </StatusBadge>
      ),
    },
    {
      key: "createdAt",
      label: "Created",
      render: (value) => formatDate(value as string),
    },
    {
      key: "createdBy",
      label: "Created By",
      render: (value) => {
        const v = value as { email?: string } | null | undefined;
        return v?.email ?? "—";
      },
    },
  ];

  return (
    <>
      <SimpleTable<LookalikeModelV2>
        columns={columns}
        actions={actions}
        data={data}
        loading={query.isLoading}
        error={query.error?.message}
        emptyMessage="No lookalike models yet. Create one to get started."
        onRowClick={(row) => navigate(`/lookalike-models/${row._id}`, { state: { fromTab, fromPage: page } })}
        onActionTrigger={(actionId, row) => {
          if (actionId === "delete") {
            confirm({
              title: "Delete model",
              description: `Are you sure you want to delete "${row.name}"? This cannot be undone.`,
              onConfirm: () => deleteMutation.mutate(row._id),
            });
          }
        }}
      />
      {totalPages > 1 && (
        <SimplePagination
          className="pb-4"
          totalPages={totalPages}
          currentPage={page}
          onPageChange={(p) => { setPage(p); onPageChange(p); }}
        />
      )}
    </>
  );
}

function BatchesTab({
  onRowClick,
  initialPage,
  onPageChange,
}: {
  onRowClick: (batch: LookalikeModelBatch) => void;
  initialPage: number;
  onPageChange: (p: number) => void;
}) {
  const { query, page, setPage } = useCrudQuery<LookalikeModelBatch>(
    "lookalike_model_batches",
    { sortBy: { key: "createdAt", direction: "desc" }, page: initialPage },
    { keyPrefix: ["lookalike-model-batches"] }
  );
  const data = query.data?.items;
  const totalPages = query.data?.numPages ?? 1;

  const columns: Column<LookalikeModelBatch>[] = [
    { key: "name", label: "Name" },
    {
      key: "status",
      label: "Status",
      render: (value) => (
        <StatusBadge intent={datasetStatusToIntent(String(value ?? ""))}>
          {String(value ?? "—")}
        </StatusBadge>
      ),
    },
    {
      key: "lookalikeModelIds",
      label: "Models",
      render: (value) => {
        const ids = value as string[] | undefined;
        return ids?.length ? String(ids.length) : "—";
      },
    },
    {
      key: "createdAt",
      label: "Created",
      render: (value) => formatDate(value as string),
    },
    {
      key: "createdBy",
      label: "Created By",
      render: (value) => {
        const v = value as { email?: string } | null | undefined;
        return v?.email ?? "—";
      },
    },
  ];

  return (
    <>
      <SimpleTable<LookalikeModelBatch>
        columns={columns}
        data={data}
        loading={query.isLoading}
        error={query.error?.message}
        emptyMessage="No batches yet. Create one to get started."
        onRowClick={onRowClick}
      />
      {totalPages > 1 && (
        <SimplePagination
          className="pb-4"
          totalPages={totalPages}
          currentPage={page}
          onPageChange={(p) => { setPage(p); onPageChange(p); }}
        />
      )}
    </>
  );
}

function DeliveriesTab({ initialPage, onPageChange }: { initialPage: number; onPageChange: (p: number) => void }) {
  const { query, page, setPage } = useCrudQuery<LookalikeModelDeliveryV2>(
    "lookalike_model_deliveries",
    { sortBy: { key: "createdAt", direction: "desc" }, page: initialPage },
    { keyPrefix: ["lookalike-model-deliveries-v2"] }
  );
  const data = query.data?.items;
  const totalPages = query.data?.numPages ?? 1;

  const columns: Column<LookalikeModelDeliveryV2>[] = [
    {
      key: "modelName",
      label: "Model Name",
      render: (value) => (value as string) || "—",
    },
    {
      key: "percentile",
      label: "Percentile",
      render: (value) => (value != null ? `${value}%` : "—"),
    },
    {
      key: "status",
      label: "Status",
      render: (value) => (
        <StatusBadge intent={datasetStatusToIntent(value as string)}>
          {(value as string) ?? "—"}
        </StatusBadge>
      ),
    },
    {
      key: "createdAt",
      label: "Created",
      render: (value) => formatDate(value as string),
    },
    {
      key: "createdBy",
      label: "Created By",
      render: (value) => {
        const v = value as { email?: string } | null | undefined;
        return v?.email ?? "—";
      },
    },
  ];

  return (
    <>
      <SimpleTable<LookalikeModelDeliveryV2>
        columns={columns}
        data={data}
        loading={query.isLoading}
        error={query.error?.message}
        emptyMessage="No deliveries yet."
      />
      {totalPages > 1 && (
        <SimplePagination
          className="pb-4"
          totalPages={totalPages}
          currentPage={page}
          onPageChange={(p) => { setPage(p); onPageChange(p); }}
        />
      )}
    </>
  );
}

export default function LookalikeModelsV2Page() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get("tab") as TabValue) ?? "models";
  const modelsPage = parseInt(searchParams.get("modelsPage") ?? "1", 10);
  const batchesPage = parseInt(searchParams.get("batchesPage") ?? "1", 10);
  const deliveriesPage = parseInt(searchParams.get("deliveriesPage") ?? "1", 10);

  const updateParams = (updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => next.set(k, v));
    setSearchParams(next, { replace: true });
  };

  const setActiveTab = (tab: TabValue) => updateParams({ tab });
  const [isModelsModalOpen, setIsModelsModalOpen] = useState(false);
  const [isBatchesModalOpen, setIsBatchesModalOpen] = useState(false);

  return (
    <ListViewPageLayout
      header={
        <div className="flex flex-row items-center justify-between gap-4 w-full">
          <h2 className="text-h5 sb flex flex-row items-center gap-2">
            <UsersRound />
            Lookalike Models
          </h2>
        </div>
      }
    >
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between px-4 pt-4">
          <SimpleTabs<TabValue>
            options={TAB_OPTIONS}
            active={activeTab}
            onClick={setActiveTab}
          />
          {activeTab === "models" && (
            <Button onClick={() => setIsModelsModalOpen(true)}>
              <Plus size={16} className="mr-1.5" />
              New Model
            </Button>
          )}
          {activeTab === "batches" && (
            <Button onClick={() => setIsBatchesModalOpen(true)}>
              <Plus size={16} className="mr-1.5" />
              New Batch
            </Button>
          )}
        </div>

        {activeTab === "models" && (
          <ModelsTab
            fromTab={activeTab}
            initialPage={modelsPage}
            onPageChange={(p) => updateParams({ modelsPage: String(p) })}
          />
        )}
        {activeTab === "batches" && (
          <BatchesTab
            onRowClick={(batch) => navigate(`/lookalike-models/batches/${batch._id}`, { state: { fromTab: activeTab, fromPage: batchesPage } })}
            initialPage={batchesPage}
            onPageChange={(p) => updateParams({ batchesPage: String(p) })}
          />
        )}
        {activeTab === "deliveries" && (
          <DeliveriesTab
            initialPage={deliveriesPage}
            onPageChange={(p) => updateParams({ deliveriesPage: String(p) })}
          />
        )}
      </div>

      <CreateModelModal open={isModelsModalOpen} onOpenChange={setIsModelsModalOpen} />
      <CreateBatchModal
        open={isBatchesModalOpen}
        onOpenChange={setIsBatchesModalOpen}
      />
    </ListViewPageLayout>
  );
}
