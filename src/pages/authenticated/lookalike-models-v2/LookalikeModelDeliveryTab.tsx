import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import { ExternalLink, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import Button from "@/components/Button";
import Modal from "@/components/Modal";
import SelectMultiFreeform from "@/components/SelectMultiFreeform";
import SimpleTable, { type Column } from "@/components/SimpleTable";
import { StatusBadge } from "@/components/StatusBadge";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { API } from "@/lib/services/api";
import { datasetStatusToIntent } from "@/lib/statusIntentMaps";
import { countryIsoA2ToName } from "@/lib/valueFormatters";
import * as constants from "@/models/Audience/constants";
import type { LookalikeModelDeliveryV2, LookalikeModelV2 } from "@/models/LookalikeModelV2";
import ShadcnButton from "@/components/ui/ShadcnButton";

dayjs.extend(RelativeTime);

// ─── Constants ───────────────────────────────────────────────────────────────

const PERCENTILE_OPTIONS = [
  { label: "Top 1%",  topPct: 1  },
  { label: "Top 2%",  topPct: 2  },
  { label: "Top 5%",  topPct: 5  },
  { label: "Top 10%", topPct: 10 },
  { label: "Top 20%", topPct: 20 },
  { label: "Top 30%", topPct: 30 },
  { label: "Top 40%", topPct: 40 },
  { label: "Top 50%", topPct: 50 },
];

const COUNTRY_OPTIONS = constants.countries.map((code) => ({
  type: "select-option" as const,
  label: code === "Global" ? "Global" : `${countryIsoA2ToName(code)} (${code})`,
  value: code,
}));

// ─── Helpers ─────────────────────────────────────────────────────────────────

// Ported from apa-api conversations.js
function calculateSizeFromPercentile(percentile: number): number {
  const x = 100 - percentile;
  const points: [number, number][] = [
    [1, 7], [2, 13.8], [3, 19.5], [4, 26], [5, 32],
    [10, 46], [20, 55], [30, 60], [40, 63.5], [50, 66],
  ];
  if (x <= points[0][0]) return points[0][1];
  if (x >= points[points.length - 1][0]) return points[points.length - 1][1];
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    if (x >= x1 && x <= x2) {
      return y1 + ((x - x1) / (x2 - x1)) * (y2 - y1);
    }
  }
  return 0;
}

function formatSize(millions: number): string {
  if (millions >= 1000) return `~${(millions / 1000).toFixed(1)}B users`;
  return `~${millions.toFixed(1)}M users`;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const d = dayjs(value);
  return d.isValid() ? d.format("MMM D, YYYY") : "—";
}

// ─── Shared delivery form fields ─────────────────────────────────────────────

function DeliveryForm({
  topPct,
  onTopPctChange,
  countries,
  onCountriesChange,
  estimatedSize,
}: {
  topPct: number | null;
  onTopPctChange: (v: number | null) => void;
  countries: string[];
  onCountriesChange: (v: string[]) => void;
  estimatedSize: number | null;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium">Percentile</label>
        <select
          className="border border-neutral-400 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          value={topPct ?? ""}
          onChange={(e) => onTopPctChange(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">Select percentile…</option>
          {PERCENTILE_OPTIONS.map((o) => (
            <option key={o.topPct} value={o.topPct}>{o.label}</option>
          ))}
        </select>
        {estimatedSize !== null && (
          <p className="text-xs text-gray-500 mt-0.5">
            Estimated size:{" "}
            <span className="font-semibold text-gray-700">{formatSize(estimatedSize)}</span>
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium">Geo</label>
        <SelectMultiFreeform
          value={countries}
          options={COUNTRY_OPTIONS}
          placeholder="Select countries…"
          onValueChange={(vals) => onCountriesChange(vals.map(String))}
        />
      </div>
    </div>
  );
}

// ─── Hook: debounced size estimate ───────────────────────────────────────────

function useEstimatedSize(topPct: number | null): number | null {
  const [size, setSize] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    clearTimeout(timerRef.current);
    if (topPct === null) { setSize(null); return; }
    timerRef.current = setTimeout(() => {
      setSize(calculateSizeFromPercentile(100 - topPct));
    }, 300);
    return () => clearTimeout(timerRef.current);
  }, [topPct]);

  return size;
}

// ─── Quick Delivery modal ────────────────────────────────────────────────────

function QuickDeliveryModal({
  open,
  onOpenChange,
  model,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  model: LookalikeModelV2;
}) {
  const queryClient = useQueryClient();
  const [topPct, setTopPct] = useState<number | null>(null);
  const [countries, setCountries] = useState<string[]>(["US"]);
  const estimatedSize = useEstimatedSize(topPct);

  const reset = () => { setTopPct(null); setCountries(["US"]); };

  const mutation = useMutation({
    mutationFn: () =>
      API.createLookalikeModelDeliveryV2({
        lookalikeModelId: model._id,
        percentile: 100 - topPct!,
        countries,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["lookalike-model-deliveries-v2", model._id],
      });
      toast.success("Delivery created.");
      onOpenChange(false);
      reset();
    },
    onError: (err: Error) =>
      toast.error(err.message || "Failed to create delivery."),
  });

  const canSubmit = topPct !== null && countries.length > 0;

  return (
    <Modal
      title="On Demand Delivery"
      description="Deliver this lookalike audience directly."
      open={open}
      onOpenChange={(next) => { onOpenChange(next); if (!next) reset(); }}
      wrapperClassName="max-w-lg"
      autoFocus
    >
      <div className="flex flex-col gap-6">
        <DeliveryForm
          topPct={topPct}
          onTopPctChange={setTopPct}
          countries={countries}
          onCountriesChange={setCountries}
          estimatedSize={estimatedSize}
        />
        <div className="flex justify-end gap-2">
          <ShadcnButton
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={mutation.isPending}
          >
            Cancel
          </ShadcnButton>
          <ShadcnButton
            disabled={!canSubmit || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            Deliver
          </ShadcnButton>
        </div>
      </div>
    </Modal>
  );
}

// ─── Audience Creator modal ──────────────────────────────────────────────────

function AudienceCreatorModal({
  open,
  onOpenChange,
  model,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  model: LookalikeModelV2;
}) {
  const navigate = useNavigate();
  const { data: orgData } = useCurrentOrganization();
  const [topPct, setTopPct] = useState<number | null>(null);
  const [countries, setCountries] = useState<string[]>(["US"]);
  const estimatedSize = useEstimatedSize(topPct);

  const reset = () => { setTopPct(null); setCountries(["US"]); };

  const mutation = useMutation({
    mutationFn: async () => {
      const dataSource = orgData?.organization?.defaultDataSource ?? null;
      const conversation = await API.createConversation({ dataSource });

      const percentile = 100 - topPct!;
      const lookalikeModel = {
        org_id: model.orgId ?? "",
        dataset_id: model.datasetId ?? "",
        name: model.name,
        key: model.modelKey ?? "",
        expected_size: calculateSizeFromPercentile(percentile) * 1_000_000,
        org_name: model.orgName ?? "",
        seed_id: model.seedId ?? "",
        percentile,
      };

      await API.updateConversation(conversation._id, {
        ...conversation,
        audience: {
          ...conversation.audience,
          models: [lookalikeModel],
          countries,
          filters: {
            ...conversation.audience.filters,
            countries,
          },
        },
      });

      return conversation._id;
    },
    onSuccess: (conversationId) => {
      toast.success("Audience created.");
      onOpenChange(false);
      reset();
      navigate(`/conversations/${conversationId}/assistant`);
    },
    onError: (err: Error) =>
      toast.error(err.message || "Failed to create audience."),
  });

  const canSubmit = topPct !== null && countries.length > 0;

  return (
    <Modal
      title="Open in Audience Creator"
      description="Create a new audience with this model pre-applied."
      open={open}
      onOpenChange={(next) => { onOpenChange(next); if (!next) reset(); }}
      wrapperClassName="max-w-lg"
      autoFocus
    >
      <div className="flex flex-col gap-6">
        <DeliveryForm
          topPct={topPct}
          onTopPctChange={setTopPct}
          countries={countries}
          onCountriesChange={setCountries}
          estimatedSize={estimatedSize}
        />
        <div className="flex justify-end gap-2">
          <ShadcnButton
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={mutation.isPending}
          >
            Cancel
          </ShadcnButton>
          <ShadcnButton
            disabled={!canSubmit || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            Create Audience
          </ShadcnButton>
        </div>
      </div>
    </Modal>
  );
}

// ─── Main tab ────────────────────────────────────────────────────────────────

export function LookalikeModelDeliveryTab({ model }: { model: LookalikeModelV2 }) {
  const [onDemandOpen, setOnDemandOpen] = useState(false);
  const [audienceCreatorOpen, setAudienceCreatorOpen] = useState(false);

  const { data: deliveries, isLoading, error } = useQuery({
    queryKey: ["lookalike-model-deliveries-v2", model._id],
    queryFn: async () => {
      const res = await API.listLookalikeModelDeliveriesV2({ lookalikeModelId: model._id });
      return [...(res.items ?? [])].sort((a, b) => {
        if (!a.createdAt) return 1;
        if (!b.createdAt) return -1;
        return b.createdAt.localeCompare(a.createdAt);
      });
    },
  });

  const columns: Column<LookalikeModelDeliveryV2>[] = [
    {
      key: "percentile",
      label: "Percentile",
      render: (value) =>
        value != null ? `Top ${100 - Number(value)}%` : "—",
    },
    {
      key: "countries",
      label: "Countries",
      render: (value) => {
        const codes = value as string[] | undefined;
        if (!codes?.length) return "—";
        if (codes.length <= 3) return codes.join(", ");
        return `${codes.slice(0, 3).join(", ")} +${codes.length - 3} more`;
      },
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
    <div className="mt-4 flex flex-col gap-4">
      {/* On Demand Delivery section */}
      <div className="flex flex-col">
        <div className="flex items-start justify-between gap-8 px-4 mb-2">
          <div>
            <h3 className="text-sm font-semibold text-gray-800">On Demand Delivery</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Deliver this lookalike audience at a selected percentile for the chosen countries.
              This is a <span className="font-semibold text-gray-700">one-time, on-demand delivery</span> (typically
              completed within 4–5 hours), unlike standard audience deliveries which run on a recurring overnight schedule.
            </p>
          </div>
          <Button
            preset="royal"
            className="gap-2 shrink-0"
            onClick={() => setOnDemandOpen(true)}
          >
            <Zap size={15} />
            New On Demand Delivery
          </Button>
        </div>
        <SimpleTable<LookalikeModelDeliveryV2>
          columns={columns}
          data={deliveries}
          loading={isLoading}
          error={error?.message}
          emptyMessage="No on demand deliveries yet."
        />
      </div>

      {/* Audience Creator section */}
      <hr className="border-black/10 mx-4 mt-2" />
      <div className="flex items-center justify-between px-4 pt-2">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">Audience Creator</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Build a full audience with this model pre-applied. Supports additional filters,
            keywords, and demographic targeting.
          </p>
        </div>
        <Button
          preset="gray"
          className="gap-2 border border-gray-300 bg-white shrink-0"
          onClick={() => setAudienceCreatorOpen(true)}
        >
          Open in Audience Creator
          <ExternalLink size={14} />
        </Button>
      </div>

      <QuickDeliveryModal
        open={onDemandOpen}
        onOpenChange={setOnDemandOpen}
        model={model}
      />
      <AudienceCreatorModal
        open={audienceCreatorOpen}
        onOpenChange={setAudienceCreatorOpen}
        model={model}
      />
    </div>
  );
}
