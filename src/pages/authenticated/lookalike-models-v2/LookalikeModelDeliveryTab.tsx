import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import { ExternalLink, Loader2, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import Button from "@/components/Button";
import Modal from "@/components/Modal";
import SimpleTable, { type Column } from "@/components/SimpleTable";
import { StatusBadge } from "@/components/StatusBadge";
import PercentileSlider from "@/components/ui/PercentileSlider";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { API } from "@/lib/services/api";
import { datasetStatusToIntent } from "@/lib/statusIntentMaps";
import { countryIsoA2ToName } from "@/lib/valueFormatters";
import * as constants from "@/models/Audience/constants";
import type { AudienceFilters } from "@/models/Audience";
import type { LookalikeModelDeliveryV2, LookalikeModelV2 } from "@/models/LookalikeModelV2";
import ShadcnButton from "@/components/ui/ShadcnButton";

dayjs.extend(RelativeTime);

// ─── Constants ───────────────────────────────────────────────────────────────

const SLIDER_LABELS = ["1%", "10%", "20%", "30%", "40%", "50% MAX"];

const COMMON_GEOS = ["Global", "US", "GB", "CA", "AU", "DE", "FR"];

const ALL_COUNTRY_OPTIONS = constants.countries.map((code) => ({
  code,
  label: code === "Global" ? "Global" : `${countryIsoA2ToName(code)} (${code})`,
}));

// ─── GeoSelector ─────────────────────────────────────────────────────────────

function GeoSelector({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownRect, setDropdownRect] = useState<DOMRect | null>(null);

  const updateDropdownRect = () => {
    if (searchRef.current) setDropdownRect(searchRef.current.getBoundingClientRect());
  };

  useEffect(() => {
    if (!showSearch) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !searchRef.current?.contains(target) &&
        !dropdownRef.current?.contains(target)
      ) {
        setShowSearch(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [showSearch]);
  const { data: orgData } = useCurrentOrganization();
  const audienceFeatures = orgData?.organization?.audienceFeatures;

  // Restrict to org-allowed countries if restrictions are enabled
  const availableOptions =
    audienceFeatures?.hasCountryRestrictions && audienceFeatures.allowedCountries?.length
      ? ALL_COUNTRY_OPTIONS.filter((o) => audienceFeatures.allowedCountries.includes(o.code))
      : ALL_COUNTRY_OPTIONS;

  // Only show common geo pills that are actually available
  const visibleCommonGeos = COMMON_GEOS.filter((code) =>
    availableOptions.some((o) => o.code === code)
  );

  const isSelected = (code: string) => value.includes(code);

  const toggle = (code: string) => {
    onChange(
      isSelected(code) ? value.filter((c) => c !== code) : [...value, code]
    );
  };

  const extraSelected = value.filter((c) => !COMMON_GEOS.includes(c));

  const searchResults = availableOptions.filter(
    (o) =>
      !value.includes(o.code) &&
      o.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {visibleCommonGeos.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => toggle(code)}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
              isSelected(code)
                ? "bg-royal text-white"
                : "bg-white/70 text-gray-600 hover:bg-white"
            }`}
          >
            {code}
          </button>
        ))}
        {extraSelected.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => toggle(code)}
            className="px-2.5 py-1 rounded-full text-xs font-semibold bg-royal text-white"
          >
            {code} ×
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setShowSearch((v) => !v);
            setTimeout(() => {
              searchRef.current?.focus();
              updateDropdownRect();
            }, 50);
          }}
          className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/70 text-gray-500 hover:bg-white"
        >
          + More
        </button>
      </div>

      {showSearch && (
        <input
          ref={searchRef}
          value={search}
          onChange={(e) => { setSearch(e.target.value); updateDropdownRect(); }}
          placeholder="Search countries…"
          className="w-full rounded-lg border border-royal/20 bg-white/80 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-royal/30"
        />
      )}

      {showSearch && dropdownRect && createPortal(
        <div
          style={{
            position: "fixed",
            top: dropdownRect.bottom + 4,
            left: dropdownRect.left,
            width: dropdownRect.width,
            zIndex: 9999,
          }}
          ref={dropdownRef}
          className="max-h-48 overflow-y-auto rounded-lg bg-white shadow-xl border border-royal/20"
        >
          {searchResults.length > 0 ? searchResults.map((o) => (
            <button
              key={o.code}
              type="button"
              onClick={() => { toggle(o.code); setSearch(""); }}
              className="w-full px-3 py-2 text-left text-sm hover:bg-royal/5"
            >
              {o.label}
            </button>
          )) : (
            <p className="px-3 py-2 text-sm text-gray-400">No matches</p>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}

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
  estimatedSizeLoading,
}: {
  topPct: number;
  onTopPctChange: (v: number) => void;
  countries: string[];
  onCountriesChange: (v: string[]) => void;
  estimatedSize: number;
  estimatedSizeLoading: boolean;
}) {
  return (
    <div className="bg-royal/5 rounded-xl p-4 flex flex-col gap-3">
      {/* Percentile */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-gray-700">Top</span>
        <span className="bg-white border border-royal/20 rounded-full px-3 py-0.5 text-sm font-bold text-royal tabular-nums">
          {topPct}%
        </span>
      </div>
      <p className="text-xs text-gray-500 -mt-1">
        To capture the most valuable customer segments. Maximum threshold is 50%.
      </p>
      <PercentileSlider
        value={[topPct]}
        min={1}
        max={50}
        labels={SLIDER_LABELS}
        onValueChange={(vals) => onTopPctChange(vals[0])}
      />

      <hr className="border-royal/10" />

      {/* Geo */}
      <GeoSelector value={countries} onChange={onCountriesChange} />

      <p className="text-xs text-gray-500 text-right flex items-center justify-end gap-1.5">
        Estimated size:{" "}
        {estimatedSizeLoading ? (
          <Loader2 size={12} className="animate-spin text-royal" />
        ) : (
          <span className="font-semibold text-gray-700">{formatSize(estimatedSize)}</span>
        )}
      </p>
    </div>
  );
}

// ─── Hook: debounced size estimate ───────────────────────────────────────────

function useEstimatedSize(
  topPct: number,
  countries: string[],
  model: LookalikeModelV2,
  dataSourceId: string | undefined
): { size: number; isLoading: boolean } {
  const [size, setSize] = useState(() => calculateSizeFromPercentile(100 - topPct));
  const [isLoading, setIsLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const countriesKey = countries.join(",");

  useEffect(() => {
    clearTimeout(timerRef.current);
    setIsLoading(true);
    timerRef.current = setTimeout(async () => {
      if (!dataSourceId) {
        setSize(calculateSizeFromPercentile(100 - topPct));
        setIsLoading(false);
        return;
      }
      try {
        const result = await API.calculateScale({
          audience: {
            filters: { countries },
            models: [
              {
                org_id: model.orgId ?? "",
                dataset_id: model.datasetId ?? "",
                name: model.name,
                key: model.modelKey ?? "",
                expected_size: calculateSizeFromPercentile(100 - topPct) * 1_000_000,
                org_name: model.orgName ?? "",
                seed_id: model.seedId ?? "",
                percentile: 100 - topPct,
              },
            ],
          },
          data_source: dataSourceId,
        });
        if (result.value) {
          setSize(result.value / 1_000_000);
        } else if (countries.some((c) => c === "US" || c === "Global")) {
          setSize(calculateSizeFromPercentile(100 - topPct));
        }
      } catch {
        setSize(calculateSizeFromPercentile(100 - topPct));
      } finally {
        setIsLoading(false);
      }
    }, 500);
    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topPct, countriesKey, model._id, dataSourceId]);

  return { size, isLoading };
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
  const { data: orgData } = useCurrentOrganization();
  const defaultCountries = orgData?.organization?.audienceFeatures?.defaultCountries;
  const dataSourceId = orgData?.organization?.defaultDataSource?._id;
  const [topPct, setTopPct] = useState<number>(10);
  const [countries, setCountries] = useState<string[]>(defaultCountries?.length ? defaultCountries : ["US"]);
  const { size: estimatedSize, isLoading: estimatedSizeLoading } = useEstimatedSize(topPct, countries, model, dataSourceId);

  const reset = () => { setTopPct(10); setCountries(defaultCountries?.length ? defaultCountries : ["US"]); };

  const mutation = useMutation({
    mutationFn: () =>
      API.createLookalikeModelDeliveryV2({
        lookalikeModelId: model._id,
        percentile: 100 - topPct,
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

  const canSubmit = countries.length > 0;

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
          estimatedSizeLoading={estimatedSizeLoading}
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
  const defaultCountries = orgData?.organization?.audienceFeatures?.defaultCountries;
  const dataSourceId = orgData?.organization?.defaultDataSource?._id;
  const [topPct, setTopPct] = useState<number>(10);
  const [countries, setCountries] = useState<string[]>(defaultCountries?.length ? defaultCountries : ["US"]);
  const { size: estimatedSize, isLoading: estimatedSizeLoading } = useEstimatedSize(topPct, countries, model, dataSourceId);

  const reset = () => { setTopPct(10); setCountries(defaultCountries?.length ? defaultCountries : ["US"]); };

  const mutation = useMutation({
    mutationFn: async () => {
      const dataSource = orgData?.organization?.defaultDataSource ?? null;
      const conversation = await API.createConversation({ dataSource });

      const percentile = 100 - topPct;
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
          } as unknown as AudienceFilters,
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

  const canSubmit = countries.length > 0;

  return (
    <Modal
      title="Open in Audience Builder"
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
          estimatedSizeLoading={estimatedSizeLoading}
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
          <h3 className="text-sm font-semibold text-gray-800">Standard Daily Delivery</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Build a full audience with this model pre-applied. Supports additional filters,
            keywords, and demographic targeting.
          </p>
        </div>
        <Button
          preset="royal"
          className="gap-2 shrink-0"
          onClick={() => setAudienceCreatorOpen(true)}
        >
          Open in Audience Builder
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
