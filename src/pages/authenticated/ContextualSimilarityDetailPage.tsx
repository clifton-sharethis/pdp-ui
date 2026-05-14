import { Input } from "@/components/Input";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import Select from "@/components/Select";
import { SimpleTabs } from "@/components/SimpleTabs";
import { StatusBadge } from "@/components/StatusBadge";
import { TagInput } from "@/components/TagInput";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import { contextualSimilarityModelStatusToIntent } from "@/lib/statusIntentMaps";
import { cn } from "@/lib/utils";
import {
  buildRegionSelectOptions,
  findRegionSelectValue,
  type RegionSelectOption,
} from "@/models/countriesOptions";
import {
  contextualSimilarityDetailFormToPayload,
  contextualSimilarityModelToDetailForm,
  type ContextualSimilarityDetailForm,
  type ContextualSimilarityModelPayload,
} from "@/models/ContextualSimilarityModel";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useNavigate, useParams } from "react-router";
import { CandidateUrlsTab } from "./contextual-similarity/CandidateUrlsTab";
import { CandidateUrlsInvalidEmptyState } from "./contextual-similarity/CandidateUrlsInvalidEmptyState";
import { ContextualSimilarityDeliveryDetailsPanel } from "./contextual-similarity/ContextualSimilarityDeliveryDetailsPanel";
import {
  mergeUniqueUrls,
  parseUrlsFromInput,
} from "./contextual-similarity/inputUrls";

import {
  CreateSimilarUrlsModal,
  type CreateSimilarUrlsFormData,
} from "./CreateSimilarUrlsModal";
// import { DemoCloneButton } from "./contextual-similarity/DemoCloneButton";
// import { DemoInsightsProcessedButton } from "./contextual-similarity/DemoInsightsProcessedButton";
// import { DemoProcessButton } from "./contextual-similarity/DemoProcessButton";
import { CsmInsightsPanel } from "./contextual-similarity/CsmInsightsPanel";

type SelectOption = { label: string; value: string };

type TabValue = "settings" | "candidate-urls" | "insights" | "delivery-details";

const TAB_SETTINGS: TabValue = "settings";
const TAB_CANDIDATE_URLS: TabValue = "candidate-urls";
const TAB_INSIGHTS: TabValue = "insights";
const TAB_DELIVERY_DETAILS: TabValue = "delivery-details";

const VALID_TABS: readonly TabValue[] = [
  TAB_SETTINGS,
  TAB_CANDIDATE_URLS,
  TAB_INSIGHTS,
  TAB_DELIVERY_DETAILS,
];

const CATEGORY_OPTIONS: SelectOption[] = [
  { label: "Online Media Measurement", value: "online_media_measurement" },
];

function getDisplayModelName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "—";
  const parts = trimmed.split(">");
  const last = parts[parts.length - 1]?.trim();
  return last || trimmed;
}

function CandidateUrlsStep({
  urlsTextDraft,
  onUrlsTextDraftChange,
  inputUrls,
  onInputUrlsChange,
  disabled,
  title,
  hideUpload,
}: {
  urlsTextDraft: string;
  onUrlsTextDraftChange: (value: string) => void;
  inputUrls: string[];
  onInputUrlsChange: (urls: string[]) => void;
  disabled?: boolean;
  title?: string;
  hideUpload?: boolean;
}) {
  const isDisabled = !!disabled;
  const shouldHideUpload = !!hideUpload || isDisabled;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileHint, setFileHint] = useState<string | null>(null);

  const urlCount = useMemo(
    () => parseUrlsFromInput(urlsTextDraft).length,
    [urlsTextDraft]
  );

  const processFile = (file: File | undefined) => {
    if (!file) return;
    const ext = file.name.match(/\.([^.]+)$/)?.[1]?.toLowerCase();
    if (ext !== "csv") {
      setFileHint(
        `".${ext || "unknown"}" is not supported. Please use a .csv file.`
      );
      return;
    }
    setFileHint(null);

    file.text().then((text) => {
      const fromFile = parseUrlsFromInput(text);
      const merged = mergeUniqueUrls(inputUrls, fromFile);
      onInputUrlsChange(merged);
      onUrlsTextDraftChange(merged.join("\n"));
    });
  };

  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    processFile(e.dataTransfer.files?.[0]);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    processFile(e.target.files?.[0]);
    e.target.value = "";
  };

  return (
    <div className="space-y-2">
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-neutral-100">
          <span>{title || "Copy-Paste Or Upload CSV"}</span>
        </div>
      </div>

      {shouldHideUpload ? (
        <div className="space-y-2">
          <textarea
            value={urlsTextDraft}
            onChange={
              isDisabled
                ? undefined
                : (e) => {
                    const next = e.target.value;
                    onUrlsTextDraftChange(next);
                    onInputUrlsChange(parseUrlsFromInput(next));
                  }
            }
            placeholder="Paste URLs here (one per line)"
            disabled={isDisabled}
            rows={8}
            aria-label={
              title ? `${title} (one per line)` : "URLs (one per line)"
            }
            className={cn(
              "w-full min-h-[160px] rounded-md border border-neutral-200 px-3 py-2 text-sm placeholder:text-neutral-400 resize-y bg-white",
              isDisabled
                ? " text-neutral-400 cursor-not-allowed border-[#A4A4B8] opacity-50"
                : "bg-white text-neutral-100"
            )}
          />
          <p className="text-xs text-neutral-400">
            Use new lines to separate URLs • URLs count: {urlCount}
          </p>
        </div>
      ) : (
        <div className="flex flex-row gap-6 items-start">
          <div className="flex-[2] space-y-2">
            <textarea
              value={urlsTextDraft}
              onChange={(e) => {
                const next = e.target.value;
                onUrlsTextDraftChange(next);
                onInputUrlsChange(parseUrlsFromInput(next));
              }}
              placeholder="Paste URLs here (one per line)"
              rows={8}
              aria-label="Paste URLs here (one per line)"
              className={cn(
                "w-full min-h-[160px] rounded-md border px-3 py-2 text-sm placeholder:text-neutral-400 resize-y",
                isDisabled
                  ? "border-[#A4A4B8] bg-neutral-100 text-neutral-400 cursor-not-allowed"
                  : "border-neutral-200 bg-white text-neutral-100"
              )}
            />
            <p className="text-xs text-neutral-400">
              Use new lines to separate URLs • URLs count: {urlCount}
            </p>
          </div>

          <div className="w-px bg-neutral-200 self-stretch relative">
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-semibold uppercase tracking-wide text-neutral-400 bg-white px-2">
              OR
            </span>
          </div>

          <div className="flex-[1]">
            <div
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "cursor-pointer rounded-lg border border-neutral-200 bg-white p-6 min-h-[220px] flex flex-col items-center justify-center text-center transition-colors",
                dragActive && "border-royal bg-royal/5"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleFileInputChange}
              />

              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-royal/10">
                <Upload className="h-7 w-7 text-royal" aria-hidden />
              </div>
              <p className="font-semibold text-neutral-100">
                Click to upload CSV file
              </p>
              <p className="mt-1 text-sm text-neutral-400">
                or drag and drop your file here
              </p>
              {fileHint && (
                <p className="mt-3 text-sm text-error" role="status">
                  {fileHint}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ContextualSimilarityDetailPage() {
  const { id, tab } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const effectiveTab: TabValue = VALID_TABS.includes(tab as TabValue)
    ? (tab as TabValue)
    : TAB_SETTINGS;

  const tabHref = (next: TabValue) =>
    next === TAB_SETTINGS
      ? `/contextual-similarity/${id}`
      : `/contextual-similarity/${id}/${next}`;

  const [form, setForm] = useState<ContextualSimilarityDetailForm | null>(null);
  const [urlsTextDraft, setUrlsTextDraft] = useState("");
  const [createSimilarModalOpen, setCreateSimilarModalOpen] = useState(false);
  const [createSimilarModalSeed, setCreateSimilarModalSeed] =
    useState<CreateSimilarUrlsFormData | null>(null);

  const {
    data: model,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["contextualSimilarityModel", id],
    queryFn: () => API.getContextualSimilarityModel(id!),
    enabled: !!id,
  });

  const [visitedTabs, setVisitedTabs] = useState<Set<TabValue>>(
    () => new Set([effectiveTab])
  );

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(effectiveTab)) return prev;
      const next = new Set(prev);
      next.add(effectiveTab);
      return next;
    });
  }, [effectiveTab]);

  useEffect(() => {
    setForm(null);
    setUrlsTextDraft("");
    setVisitedTabs(new Set([effectiveTab]));
    // effectiveTab intentionally excluded — only reset on id change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!model) return;
    const next = contextualSimilarityModelToDetailForm(model, CATEGORY_OPTIONS);
    setForm(next);
    setUrlsTextDraft(next.inputUrls.join("\n"));
  }, [model]);

  const regionSelectOptions = useMemo(() => buildRegionSelectOptions(), []);

  const modelStatus = form?.status;
  const deliveryStatus = form?.statsocialDelivery?.status;
  const insightsStatus = form?.dataSource?.status;

  const isModelInProgress =
    modelStatus === "submitted" || modelStatus === "processing";
  const isModelProcessed = modelStatus === "processed";
  const isDelivered = deliveryStatus === "processed";
  const isPendingDelivery = deliveryStatus === "approved";
  const areInsightsProcessed = insightsStatus === "processed";

  const processing = Boolean(form && isModelInProgress);
  const formDisabled = modelStatus !== "draft";

  const candidateCanonicalUrls = useMemo(
    () => form?.candidateUrls.map((c) => c.canonicalUrl) ?? [],
    [form?.candidateUrls]
  );

  const [insightsHasUpdates, setInsightsHasUpdates] = useState(false);
  const lastSelectionKeyRef = useRef<string>("");

  useEffect(() => {
    const sel = form?.selectedUrls ?? [];
    const key = [...sel].sort().join("\n");
    if (lastSelectionKeyRef.current === "") {
      lastSelectionKeyRef.current = key;
      return;
    }
    if (key !== lastSelectionKeyRef.current) {
      lastSelectionKeyRef.current = key;
      if (effectiveTab !== TAB_INSIGHTS) {
        setInsightsHasUpdates(true);
      }
    }
  }, [form?.selectedUrls, effectiveTab]);

  const saveMutation = useMutation({
    mutationFn: async (payload: ContextualSimilarityModelPayload) => {
      if (!id) return;
      await API.updateContextualSimilarityModel(id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["contextualSimilarityModel", id],
      });
      queryClient.invalidateQueries({
        queryKey: ["contextualSimilarityModels"],
      });
      toast.success("Saved");
    },
    onError: () => {
      toast.error("Could not save changes.");
    },
  });

  const handleSaveDraft = () => {
    if (!form) return;
    saveMutation.mutate(contextualSimilarityDetailFormToPayload(form));
  };

  useEffect(() => {
    if (!form) return;
    const invalid =
      tab !== undefined && !VALID_TABS.includes(tab as TabValue);
    const blocked =
      (effectiveTab === TAB_CANDIDATE_URLS && !isModelProcessed) ||
      (effectiveTab === TAB_INSIGHTS && !areInsightsProcessed) ||
      (effectiveTab === TAB_DELIVERY_DETAILS && !isDelivered);
    if (invalid || blocked) {
      navigate(`/contextual-similarity/${id}`, { replace: true });
    }
  }, [
    form,
    tab,
    effectiveTab,
    isModelProcessed,
    areInsightsProcessed,
    isDelivered,
    id,
    navigate,
  ]);

  // If tabs become available after updates, keep the user on Settings by default.

  const header = (
    <div className="flex w-full flex-row items-center gap-4">
      <Link
        to="/contextual-similarity"
        className="text-h5 sb flex flex-row items-center gap-2 hover:text-royal-100 transition-colors no-underline"
      >
        Contextual Similarity
      </Link>
    </div>
  );

  const tabs = useMemo(
    () => [
      { label: "Settings", value: TAB_SETTINGS as TabValue, disabled: false },
      {
        label: "Candidate URLs",
        value: TAB_CANDIDATE_URLS as TabValue,
        disabled: !isModelProcessed,
        title: !isModelProcessed ? "Model processing." : undefined,
      },
      {
        label: "Insights",
        value: TAB_INSIGHTS as TabValue,
        disabled: !areInsightsProcessed,
        notify:
          areInsightsProcessed &&
          insightsHasUpdates &&
          effectiveTab !== TAB_INSIGHTS,
        title: !areInsightsProcessed ? "Insights in process." : undefined,
      },
      {
        label: "Delivery Details",
        value: TAB_DELIVERY_DETAILS as TabValue,
        disabled: !isDelivered,
        title: !isDelivered ? "Delivery in process." : undefined,
      },
    ],
    [
      isModelProcessed,
      areInsightsProcessed,
      isDelivered,
      insightsHasUpdates,
      effectiveTab,
    ]
  );

  if (!id) {
    return (
      <div className="flex h-full min-h-0 w-full flex-1 flex-col">
        <ListViewPageLayout header={header}>
          <div className="p-6 text-sm text-neutral-400">Missing model id.</div>
        </ListViewPageLayout>
      </div>
    );
  }

  if (isLoading || (!isError && !form)) {
    return (
      <div className="flex h-full min-h-0 w-full flex-1 flex-col">
        <ListViewPageLayout header={header}>
          <div className="flex flex-1 items-center justify-center p-6">
            <Loader2 className="h-10 w-10 animate-spin text-royal" />
          </div>
        </ListViewPageLayout>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-full min-h-0 w-full flex-1 flex-col">
        <ListViewPageLayout header={header}>
          <div className="p-6 text-sm text-neutral-400">
            Could not load this model.{" "}
            <Link to="/contextual-similarity" className="text-royal underline">
              Back to list
            </Link>
          </div>
        </ListViewPageLayout>
      </div>
    );
  }

  if (!form) {
    return null;
  }

  const displayName = getDisplayModelName(form.name);

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col">
      <ListViewPageLayout
        header={
          <div className="flex flex-row items-center gap-3 w-full flex-wrap">
            <div className="flex flex-row items-center gap-2 flex-wrap min-w-0">
              <Link
                to="/contextual-similarity"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-50 text-neutral-300 hover:text-neutral-100 transition-colors shrink-0"
                aria-label="Back to Contextual Similarity list"
                title="Back"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden />
              </Link>
              <span className="text-h5 sb shrink-0">Contextual Similarity</span>
              <span className="shrink-0 text-neutral-300" aria-hidden>
                &gt;
              </span>
              <span
                className="min-w-0 truncate text-h5 sb text-neutral-100"
                title={displayName}
              >
                {displayName}
              </span>
              <StatusBadge
                intent={contextualSimilarityModelStatusToIntent(form.status)}
                className="shrink-0"
              >
                {form.status}
              </StatusBadge>
            </div>
            <div className="flex-1 flex flex-row justify-end gap-2 min-w-[8rem]">
              {/* <DemoCloneButton form={form} />
              <DemoProcessButton form={form} modelId={id} />
              <DemoInsightsProcessedButton form={form} modelId={id} /> */}
              {!formDisabled && (
                <Button
                  variant="default"
                  type="button"
                  loading={saveMutation.isPending}
                  disabled={saveMutation.isPending}
                  onClick={handleSaveDraft}
                >
                  Save
                </Button>
              )}
            </div>
          </div>
        }
      >
        <div className="flex min-h-0 flex-1 flex-col gap-6 p-6">
          <SimpleTabs<TabValue>
            options={tabs}
            active={effectiveTab}
            hidden={[]}
            onClick={(next) => {
              if (next === TAB_INSIGHTS) {
                setInsightsHasUpdates(false);
              }
              navigate(tabHref(next));
            }}
          />

          {visitedTabs.has(TAB_SETTINGS) && (
            <div
              className={cn(
                "space-y-6",
                effectiveTab !== TAB_SETTINGS && "hidden"
              )}
            >
              <div className="rounded-xl border bg-white p-6 space-y-4">
                <div className="flex gap-6">
                  <div className="w-2/3 space-y-2">
                    <span className="text-sm font-semibold text-neutral-100">
                      Model Name
                    </span>
                    <Input
                      value={form.name}
                      onChange={
                        formDisabled
                          ? undefined
                          : (e) =>
                              setForm((prev) =>
                                prev ? { ...prev, name: e.target.value } : prev
                              )
                      }
                      placeholder="Enter name"
                      disabled={formDisabled}
                    />
                  </div>
                  <div className="w-1/3 space-y-2">
                    <span className="text-sm font-semibold text-neutral-100">
                      Category
                    </span>
                    <div
                      className={cn(
                        "border border-neutral-300 rounded-[0.375rem]",
                        formDisabled && "opacity-50"
                      )}
                    >
                      <Select
                        options={CATEGORY_OPTIONS}
                        value={
                          CATEGORY_OPTIONS.find(
                            (opt) => opt.value === form.category
                          ) ?? null
                        }
                        onChange={
                          formDisabled
                            ? undefined
                            : (opt: SelectOption | null) =>
                                setForm((prev) =>
                                  prev
                                    ? { ...prev, category: opt?.value ?? "" }
                                    : prev
                                )
                        }
                        placeholder="Select category..."
                        isDisabled={formDisabled}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-6">
                  <div className="w-2/3 space-y-2">
                    <span className="text-sm font-semibold text-neutral-100">
                      Campaign Objective
                    </span>
                    <Input
                      value={form.campaignObjective}
                      onChange={
                        formDisabled
                          ? undefined
                          : (e) =>
                              setForm((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      campaignObjective: e.target.value,
                                    }
                                  : prev
                              )
                      }
                      placeholder="Enter campaign objective"
                      disabled={formDisabled}
                    />
                  </div>
                  <div className="w-1/3 space-y-2">
                    <span className="text-sm font-semibold text-neutral-100">
                      Regions
                    </span>
                    <div
                      className={cn(
                        "border border-neutral-300 rounded-[0.375rem]",
                        formDisabled && "opacity-50"
                      )}
                    >
                      <Select
                        options={regionSelectOptions}
                        getOptionValue={(o: RegionSelectOption) => o.value}
                        value={findRegionSelectValue(
                          form.countries,
                          regionSelectOptions
                        )}
                        onChange={
                          formDisabled
                            ? undefined
                            : (opt: RegionSelectOption | null) =>
                                setForm((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        countries: opt ? [...opt.codes] : [],
                                      }
                                    : prev
                                )
                        }
                        placeholder="Select regions..."
                        isDisabled={formDisabled}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-sm font-semibold text-neutral-100">
                    Brand Mentions
                  </span>
                  <TagInput
                    value={form.brands}
                    onChange={
                      formDisabled
                        ? undefined
                        : (brands) =>
                            setForm((prev) =>
                              prev ? { ...prev, brands } : prev
                            )
                    }
                    placeholder="Type and press Enter to add"
                    ariaLabel="Brand Mentions"
                    disabled={formDisabled}
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-sm font-semibold text-neutral-100">
                    Keywords for Contextual Expansion
                  </span>
                  <TagInput
                    value={form.keywords}
                    onChange={
                      formDisabled
                        ? undefined
                        : (keywords) =>
                            setForm((prev) =>
                              prev ? { ...prev, keywords } : prev
                            )
                    }
                    placeholder="Type and press Enter to add"
                    ariaLabel="Keywords for Contextual Expansion"
                    disabled={formDisabled}
                  />
                </div>
                <CandidateUrlsStep
                  urlsTextDraft={urlsTextDraft}
                  onUrlsTextDraftChange={setUrlsTextDraft}
                  inputUrls={form.inputUrls}
                  onInputUrlsChange={(inputUrls) =>
                    setForm((prev) => (prev ? { ...prev, inputUrls } : prev))
                  }
                  disabled={formDisabled}
                  hideUpload={true}
                  title="Uploaded URLs"
                />
              </div>
            </div>
          )}

          {visitedTabs.has(TAB_CANDIDATE_URLS) && !processing && (
            <div
              className={cn(
                "flex min-h-0 flex-1 flex-col",
                effectiveTab !== TAB_CANDIDATE_URLS && "hidden"
              )}
            >
              {form.candidateUrls.length === 0 ? (
                <CandidateUrlsInvalidEmptyState />
              ) : (
                <CandidateUrlsTab
                  modelId={id}
                  candidateUrls={form.candidateUrls}
                  selectedUrls={form.selectedUrls}
                  onSelectedUrlsChange={(selectedUrls) =>
                    setForm((prev) => (prev ? { ...prev, selectedUrls } : prev))
                  }
                  detailForm={form}
                  setDetailForm={setForm}
                  selectionLocked={isPendingDelivery || isDelivered}
                />
              )}
            </div>
          )}

          {visitedTabs.has(TAB_INSIGHTS) && !processing && form && (
            <div
              className={cn(
                "flex min-h-0 flex-1 flex-col",
                effectiveTab !== TAB_INSIGHTS && "hidden"
              )}
            >
              <CsmInsightsPanel
                modelId={id}
                modelDisplayName={getDisplayModelName(form.name)}
                candidateCanonicalUrls={candidateCanonicalUrls}
                selectedUrls={form.selectedUrls}
                enabled
              />
            </div>
          )}

          {visitedTabs.has(TAB_DELIVERY_DETAILS) && isDelivered && (
            <div
              className={cn(
                effectiveTab !== TAB_DELIVERY_DETAILS && "hidden"
              )}
            >
              <ContextualSimilarityDeliveryDetailsPanel form={form} />
            </div>
          )}
        </div>

        <CreateSimilarUrlsModal
          open={createSimilarModalOpen}
          onOpenChange={(next) => {
            setCreateSimilarModalOpen(next);
            if (!next) setCreateSimilarModalSeed(null);
          }}
          initialFormData={createSimilarModalSeed}
        />
      </ListViewPageLayout>
    </div>
  );
}
