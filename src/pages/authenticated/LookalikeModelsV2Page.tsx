import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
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
  { label: "Deliveries", value: "deliveries" as const },
];

function formatDate(value?: string) {
  if (!value) return "—";
  const d = dayjs(value);
  return d.isValid() ? d.format("MMM D, YYYY") : "—";
}

function ModelsTab({ onDelete }: { onDelete?: () => void }) {
  const queryClient = useQueryClient();
  const confirm = useConfirmDialog();
  const navigate = useNavigate();

  const { query, page, setPage } = useCrudQuery<LookalikeModelV2>(
    "lookalike_models",
    { sortBy: { key: "createdAt", direction: "desc" } },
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
        onRowClick={(row) => navigate(`/lookalike-models-v2/${row._id}`)}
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
          onPageChange={setPage}
        />
      )}
    </>
  );
}

function BatchesTab({
  onRowClick,
}: {
  onRowClick: (batch: LookalikeModelBatch) => void;
}) {
  const { query, page, setPage } = useCrudQuery<LookalikeModelBatch>(
    "lookalike_model_batches",
    { sortBy: { key: "createdAt", direction: "desc" } },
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
          onPageChange={setPage}
        />
      )}
    </>
  );
}

function DeliveriesTab() {
  const { data: rawData, isLoading, error } = useQuery({
    queryKey: ["lookalike-model-deliveries-v2"],
    queryFn: async () => {
      const res = await API.listLookalikeModelDeliveriesV2();
      return res.items ?? [];
    },
  });

  const data = rawData
    ? [...rawData].sort((a, b) => {
        if (!a.createdAt) return 1;
        if (!b.createdAt) return -1;
        return b.createdAt.localeCompare(a.createdAt);
      })
    : rawData;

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
    <SimpleTable<LookalikeModelDeliveryV2>
      columns={columns}
      data={data}
      loading={isLoading}
      error={error?.message}
      emptyMessage="No deliveries yet."
    />
  );
}

export default function LookalikeModelsV2Page() {
  const [activeTab, setActiveTab] = useState<TabValue>("models");
  const [isModelsModalOpen, setIsModelsModalOpen] = useState(false);
  const [isBatchesModalOpen, setIsBatchesModalOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<LookalikeModelBatch | null>(null);

  const handleBatchRowClick = (batch: LookalikeModelBatch) => {
    setSelectedBatch(batch);
    setIsBatchesModalOpen(true);
  };

  const handleBatchesModalOpenChange = (open: boolean) => {
    setIsBatchesModalOpen(open);
    if (!open) setSelectedBatch(null);
  };

  return (
    <ListViewPageLayout
      header={
        <div className="flex items-center justify-between px-4 py-4">
          <h1 className="text-2xl font-semibold">Lookalike Models</h1>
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
            <Button onClick={() => { setSelectedBatch(null); setIsBatchesModalOpen(true); }}>
              <Plus size={16} className="mr-1.5" />
              New Batch
            </Button>
          )}
        </div>

        {activeTab === "models" && <ModelsTab />}
        {activeTab === "batches" && <BatchesTab onRowClick={handleBatchRowClick} />}
        {activeTab === "deliveries" && <DeliveriesTab />}
      </div>

      <CreateModelModal open={isModelsModalOpen} onOpenChange={setIsModelsModalOpen} />
      <CreateBatchModal
        open={isBatchesModalOpen}
        onOpenChange={handleBatchesModalOpenChange}
        initialBatch={selectedBatch}
      />
    </ListViewPageLayout>
  );
}
