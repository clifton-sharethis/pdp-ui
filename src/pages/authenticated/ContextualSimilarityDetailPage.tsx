import { Badge } from "@/components/Badge";
import { Input } from "@/components/Input";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import Select from "@/components/Select";
import { SimpleTabs } from "@/components/SimpleTabs";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import {
  contextualSimilarityDetailFormToPayload,
  contextualSimilarityModelToDetailForm,
  type ContextualSimilarityDetailForm,
  type ContextualSimilarityModelPayload,
} from "@/models/ContextualSimilarityModel";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link2, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useParams } from "react-router";
import { CandidateUrlsTab } from "./contextual-similarity/CandidateUrlsTab";
import {
  mergeUniqueUrls,
  parseUrlsFromInput,
} from "./contextual-similarity/inputUrls";
import { getContextualSimilarityStatusChipClass } from "./contextual-similarity/statusChips";

type SelectOption = { label: string; value: string };

type TabValue = "settings" | "candidate-urls" | "insights" | "delivery-details";

const TAB_SETTINGS: TabValue = "settings";
const TAB_CANDIDATE_URLS: TabValue = "candidate-urls";
const TAB_INSIGHTS: TabValue = "insights";
const TAB_DELIVERY_DETAILS: TabValue = "delivery-details";

const CATEGORY_OPTIONS: SelectOption[] = [
  { label: "Online Media Measurement", value: "online_media_measurement" },
];

const REGION_OPTIONS: SelectOption[] = [
  { label: "United States", value: "us" },
  { label: "Europe", value: "europe" },
  { label: "Global", value: "global" },
];

function KeywordsTagInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  disabled,
}: {
  value: string[];
  onChange?: (tags: string[]) => void;
  placeholder?: string;
  ariaLabel: string;
  disabled?: boolean;
}) {
  const [inputValue, setInputValue] = useState("");
  const isDisabled = !!disabled;

  const addTag = (tag: string) => {
    if (isDisabled) return;
    if (!onChange) return;
    const t = tag.trim();
    if (t && !value.includes(t)) {
      onChange([...value, t]);
      setInputValue("");
    }
  };

  const removeTag = (index: number) => {
    if (isDisabled) return;
    if (!onChange) return;
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "input min-h-[38px] flex flex-wrap items-center gap-2 py-1.5 px-2",
        "border border-neutral-200 rounded-md bg-white",
        isDisabled && "border-[#A4A4B8] opacity-50"
      )}
    >
      {value.map((tag, index) => (
        <Badge
          key={`${tag}-${index}`}
          variant="gray"
          className="flex items-center gap-1 pr-1"
        >
          {tag}
          {!isDisabled && (
            <button
              type="button"
              onClick={() => removeTag(index)}
              className="hover:opacity-80 p-0.5 rounded-full"
              aria-label={`Remove ${tag}`}
            >
              x
            </button>
          )}
        </Badge>
      ))}
      {!disabled && (
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={isDisabled}
          aria-disabled={isDisabled}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addTag(inputValue);
            }
          }}
          onBlur={() => addTag(inputValue)}
          placeholder={placeholder}
          className={cn(
            "flex-1 min-w-[120px] border-0 outline-none bg-transparent text-sm placeholder:text-neutral-400",
            isDisabled
              ? "text-neutral-400 cursor-not-allowed"
              : "text-neutral-100"
          )}
        />
      )}
    </div>
  );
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
  const { id } = useParams();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<TabValue>(TAB_SETTINGS);

  const [form, setForm] = useState<ContextualSimilarityDetailForm | null>(null);
  const [urlsTextDraft, setUrlsTextDraft] = useState("");

  const {
    data: model,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["contextualSimilarityModel", id],
    queryFn: () => API.getContextualSimilarityModel(id!),
    enabled: !!id,
  });

  useEffect(() => {
    setForm(null);
    setUrlsTextDraft("");
  }, [id]);

  useEffect(() => {
    if (!model) return;
    const next = contextualSimilarityModelToDetailForm(model, CATEGORY_OPTIONS);
    setForm(next);
    setUrlsTextDraft(next.inputUrls.join("\n"));
  }, [model]);

  const processing = form
    ? ["submitted for processing", "processing"].includes(form.status)
    : false;
  const formDisabled = form ? form.status !== "draft" : true;
  const candidateUrlsSelectionLocked = form
    ? form.status === "submitted for delivery" || form.status === "delivered"
    : false;
  const isDraft = form?.status === "draft";
  const effectiveTab: TabValue = isDraft ? TAB_SETTINGS : activeTab;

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
    if (!form || form.status !== "draft") return;
    saveMutation.mutate(contextualSimilarityDetailFormToPayload(form));
  };

  useEffect(() => {
    if (!form) return;
    if (form.status === "draft" && activeTab !== TAB_SETTINGS) {
      setActiveTab(TAB_SETTINGS);
      return;
    }
    if (activeTab === TAB_DELIVERY_DETAILS && form.status !== "delivered") {
      setActiveTab(TAB_SETTINGS);
    }
  }, [form, activeTab]);

  const header = (
    <div className="flex w-full flex-row items-center gap-4">
      <Link
        to="/contextual-similarity"
        className="text-h5 sb flex flex-row items-center gap-2 hover:text-royal-100 transition-colors no-underline"
      >
        <Link2 />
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
        disabled: processing || isDraft,
        title: isDraft
          ? "Submit this model for processing to access candidate URLs."
          : processing
            ? "Processing in progress. Candidate URLs will be available once the request is complete."
            : undefined,
      },
      {
        label: "Insights",
        value: TAB_INSIGHTS as TabValue,
        disabled: processing || isDraft,
        title: isDraft
          ? "Submit this model for processing to access insights."
          : processing
            ? "Processing in progress. Insights will be available once the request is complete."
            : undefined,
      },
      {
        label: "Delivery Details",
        value: TAB_DELIVERY_DETAILS as TabValue,
        disabled: form?.status !== "delivered",
        title:
          form?.status !== "delivered"
            ? "Available when status is delivered."
            : undefined,
      },
    ],
    [processing, form?.status, isDraft]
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

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col">
      <ListViewPageLayout
        header={
          <div className="flex flex-row items-center gap-3 w-full flex-wrap">
            <div className="flex flex-row items-center gap-2 flex-wrap min-w-0">
              <Link
                to="/contextual-similarity"
                className="text-h5 sb flex flex-row items-center gap-2 hover:text-royal-100 transition-colors no-underline shrink-0"
              >
                <Link2 />
                Contextual Similarity
              </Link>
              <span
                className={`inline-flex shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold leading-none text-center ${getContextualSimilarityStatusChipClass(
                  form.status
                )}`}
              >
                {form.status}
              </span>
            </div>
            <div className="flex-1 flex flex-row justify-end gap-2 min-w-[8rem]">
              {form.status === "draft" && (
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
            onClick={setActiveTab}
          />

          {effectiveTab === TAB_SETTINGS && (
            <div className="space-y-6">
              <div className="rounded-xl border bg-white p-6 space-y-4">
                <div className="flex gap-6">
                  <div className="w-2/3 space-y-2">
                    <span className="text-sm font-semibold text-neutral-100">
                      Similar URL Name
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
                        options={REGION_OPTIONS}
                        value={
                          REGION_OPTIONS.find((opt) =>
                            form.countries.includes(opt.value)
                          ) || null
                        }
                        onChange={
                          formDisabled
                            ? undefined
                            : (opt: SelectOption | null) =>
                                setForm((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        countries: opt ? [opt.value] : [],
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
                  <Input
                    value={form.brands[0] ?? ""}
                    onChange={
                      formDisabled
                        ? undefined
                        : (e) => {
                            const v = e.target.value.trim();
                            setForm((prev) =>
                              prev ? { ...prev, brands: v ? [v] : [] } : prev
                            );
                          }
                    }
                    placeholder="Enter brand mentions"
                    disabled={formDisabled}
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-sm font-semibold text-neutral-100">
                    Keywords for Contextual Expansion
                  </span>
                  <KeywordsTagInput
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

          {effectiveTab === TAB_CANDIDATE_URLS && !processing && (
            <div className="flex min-h-0 flex-1 flex-col">
              <CandidateUrlsTab
                modelId={id}
                candidateUrls={form.candidateUrls}
                selectedUrls={form.selectedUrls}
                onSelectedUrlsChange={(selectedUrls) =>
                  setForm((prev) => (prev ? { ...prev, selectedUrls } : prev))
                }
                detailForm={form}
                setDetailForm={setForm}
                selectionLocked={candidateUrlsSelectionLocked}
              />
            </div>
          )}

          {effectiveTab === TAB_INSIGHTS && !processing && (
            <div className="rounded-xl border bg-white p-6">
              TODO: Insights content comes later
            </div>
          )}

          {effectiveTab === TAB_DELIVERY_DETAILS &&
            form.status === "delivered" && (
              <div className="rounded-xl border bg-white p-6 text-sm text-neutral-400">
                TODO: Delivery details content coming soon.
              </div>
            )}
        </div>
      </ListViewPageLayout>
    </div>
  );
}
