import {
  AlertTriangle,
  CheckCircle,
  Clock,
  HelpCircle,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import {
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Modal from "@/components/Modal";
import SimpleTooltip from "@/components/SimpleTooltip";
import { Input } from "@/components/Input";
import Select from "@/components/Select";
import { TagInput } from "@/components/TagInput";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import {
  buildRegionSelectOptions,
  findRegionSelectValue,
  type RegionSelectOption,
} from "@/models/countriesOptions";
import {
  contextualSimilarityDetailFormToPayload,
  type ContextualSimilarityDetailForm,
  type ContextualSimilarityModelPayload,
  type ContextualSimilarityModelStatus,
} from "@/models/ContextualSimilarityModel";
import { useQueryClient } from "@tanstack/react-query";

import {
  mergeUniqueUrls,
  parseUrlsFromInput,
} from "./contextual-similarity/inputUrls";

export type CreateSimilarUrlsStep = 1 | 2 | 3;

export interface CreateSimilarUrlsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * When the modal opens, seeds step 1 / URL fields from these values only
   * (no candidate URLs, selection, or delivery metadata).
   */
  initialFormData?: CreateSimilarUrlsFormData | null;
}

function FieldLabel({
  label,
  required,
  tooltip = "More information",
}: {
  label: string;
  required?: boolean;
  tooltip?: string;
}) {
  return (
    <label className="flex items-center gap-1.5 text-sm font-medium text-neutral-100">
      <span>
        {label}
        {required && (
          <span className="text-error ml-0.5" aria-hidden>
            *
          </span>
        )}
      </span>
      <SimpleTooltip value={tooltip} side="top">
        <span className="inline-flex text-royal cursor-help" aria-hidden>
          <HelpCircle className="w-4 h-4" />
        </span>
      </SimpleTooltip>
    </label>
  );
}

type SelectOption = { label: string; value: string };

export interface CreateSimilarUrlsFormData {
  name: string;
  campaignObjective: string;
  countries: string[];
  brands: string[];
  keywords: string[];
  inputUrls: string[];
  description: string;
  status: ContextualSimilarityModelStatus;
  category: string;
}

const CATEGORY_OPTIONS: SelectOption[] = [
  { label: "Online Media Measurement", value: "online_media_measurement" },
];

const INITIAL_DATA: CreateSimilarUrlsFormData = {
  name: "",
  campaignObjective: "",
  countries: [],
  category: CATEGORY_OPTIONS[0]?.value ?? "",
  brands: [],
  keywords: [],
  inputUrls: [],
  description: "",
  status: "submitted",
};

/** Maps detail form → create-modal fields only (no post-processing / delivery fields). */
export function contextualSimilarityDetailFormToCreateModalSeed(
  form: ContextualSimilarityDetailForm
): CreateSimilarUrlsFormData {
  return {
    name: form.name,
    campaignObjective: form.campaignObjective,
    countries: [...form.countries],
    brands: [...form.brands],
    keywords: [...form.keywords],
    inputUrls: [...form.inputUrls],
    description: form.description,
    category: form.category || CATEGORY_OPTIONS[0]?.value || "",
    status: INITIAL_DATA.status,
  };
}

type SimilarUrlsStepProps = {
  urls: string[];
  inputDraft: string;
  onUrlsChange: (urls: string[]) => void;
  onInputDraftChange: (value: string) => void;
  onUrlsFromFile: (file: File) => void;
};

function SimilarUrlsStep({
  urls,
  inputDraft,
  onUrlsChange,
  onInputDraftChange,
  onUrlsFromFile,
}: SimilarUrlsStepProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileHint, setFileHint] = useState<string | null>(null);

  const commitDraftTokens = () => {
    const parsed = parseUrlsFromInput(inputDraft);
    if (parsed.length === 0) return;
    onUrlsChange(mergeUniqueUrls(urls, parsed));
    onInputDraftChange("");
  };

  const removeUrlAt = (index: number) => {
    onUrlsChange(urls.filter((_, i) => i !== index));
  };

  const handleChipAreaPaste = (e: ClipboardEvent) => {
    const text = e.clipboardData.getData("text");
    if (!text) return;
    e.preventDefault();
    const parsed = parseUrlsFromInput(text);
    if (parsed.length === 0) return;
    onUrlsChange(mergeUniqueUrls(urls, parsed));
    onInputDraftChange("");
  };

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && inputDraft === "" && urls.length > 0) {
      e.preventDefault();
      onUrlsChange(urls.slice(0, -1));
      return;
    }
    if (
      e.key === "Enter" ||
      e.key === "," ||
      e.key === ";" ||
      (e.key === " " && inputDraft.trim() !== "")
    ) {
      const parsed = parseUrlsFromInput(inputDraft);
      if (parsed.length > 0) {
        e.preventDefault();
        onUrlsChange(mergeUniqueUrls(urls, parsed));
        onInputDraftChange("");
      }
    }
  };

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
    onUrlsFromFile(file);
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

  const urlCount = mergeUniqueUrls(urls, parseUrlsFromInput(inputDraft)).length;

  const handleChipAreaClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    urlInputRef.current?.focus();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6">
      <div className="shrink-0 space-y-2">
        <div className="flex items-center gap-1.5 text-sm font-medium text-neutral-100">
          <span>Copy/Paste or Upload CSV</span>
          <SimpleTooltip
            value="Paste or type URLs separated by new lines, commas, semicolons, or spaces. You can also upload a CSV—header rows and other lines without a domain are ignored."
            side="top"
          >
            <span className="inline-flex text-royal cursor-help" aria-hidden>
              <HelpCircle className="w-4 h-4" />
            </span>
          </SimpleTooltip>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-row gap-6 items-stretch">
        <div className="flex min-h-0 flex-[2] flex-col space-y-2">
          <div
            role="group"
            aria-label="URLs"
            onPaste={handleChipAreaPaste}
            onClick={handleChipAreaClick}
            className="flex min-h-[15.5rem] max-h-[15.5rem] w-full flex-1 cursor-text flex-wrap content-start items-start gap-2 overflow-y-auto rounded-md border border-neutral-300 bg-white px-2 py-2 text-sm text-neutral-100"
          >
            {urls.map((url, index) => (
              <span
                key={`${url}-${index}`}
                className="inline-flex max-w-full cursor-default items-start gap-1 rounded-md border border-royal/25 bg-royal/10 px-2 py-1 text-sm text-neutral-100 max-h-[3.25rem] overflow-hidden"
              >
                <span
                  className="min-w-0 whitespace-normal break-all text-left leading-snug overflow-hidden"
                  title={url}
                >
                  {url}
                </span>
                <button
                  type="button"
                  onClick={() => removeUrlAt(index)}
                  className="shrink-0 rounded p-0.5 text-neutral-300 hover:bg-royal/20 hover:text-neutral-100"
                  aria-label={`Remove ${url}`}
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </span>
            ))}
            <input
              ref={urlInputRef}
              type="text"
              value={inputDraft}
              onChange={(e) => onInputDraftChange(e.target.value)}
              onKeyDown={handleInputKeyDown}
              onBlur={commitDraftTokens}
              placeholder={
                urls.length === 0 ? "Paste or type URLs…" : "Add another URL…"
              }
              className="min-w-[12rem] flex-1 border-0 bg-transparent py-1 text-sm outline-none placeholder:text-neutral-300"
              aria-label="Add URLs"
            />
          </div>
          <p className="shrink-0 text-xs text-neutral-300">
            URLs count: {urlCount}
          </p>
        </div>

        <div className="relative w-px shrink-0 self-stretch bg-neutral-300">
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-semibold uppercase tracking-wide text-neutral-300 bg-white px-2">
            OR
          </span>
        </div>

        <div className="flex min-h-0 flex-[1] flex-col">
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
              "flex min-h-[10rem] flex-1 cursor-pointer flex-col items-center justify-center rounded-lg border border-neutral-300 bg-white p-6 text-center transition-colors",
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
            <p className="mt-1 text-sm text-neutral-300">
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
    </div>
  );
}

export function CreateSimilarUrlsModal({
  open,
  onOpenChange,
  initialFormData = null,
}: CreateSimilarUrlsModalProps) {
  const [step, setStep] = useState<CreateSimilarUrlsStep>(1);
  const [data, setData] = useState<CreateSimilarUrlsFormData>(INITIAL_DATA);
  const [step2Urls, setStep2Urls] = useState<string[]>([]);
  const [step2InputDraft, setStep2InputDraft] = useState("");
  const [step3Status, setStep3Status] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [step3ErrorMessage, setStep3ErrorMessage] = useState<string | null>(
    null
  );
  const queryClient = useQueryClient();
  const prevOpenRef = useRef(false);

  const regionSelectOptions = useMemo(() => buildRegionSelectOptions(), []);

  useLayoutEffect(() => {
    if (!open) {
      prevOpenRef.current = false;
      return;
    }

    if (prevOpenRef.current) return;
    prevOpenRef.current = true;

    if (initialFormData) {
      const urls = [...initialFormData.inputUrls];
      setData({
        ...INITIAL_DATA,
        name: initialFormData.name,
        campaignObjective: initialFormData.campaignObjective,
        countries: [...initialFormData.countries],
        brands: [...initialFormData.brands],
        keywords: [...initialFormData.keywords],
        inputUrls: urls,
        description: initialFormData.description,
        category: initialFormData.category || INITIAL_DATA.category,
      });
      setStep2Urls(urls);
      setStep2InputDraft("");
    } else {
      setData({ ...INITIAL_DATA });
      setStep2Urls([]);
      setStep2InputDraft("");
    }
    setStep(1);
    setStep3Status("idle");
    setStep3ErrorMessage(null);
  }, [open, initialFormData]);

  const commitUrlsFromDraft = () => {
    const inputUrls = mergeUniqueUrls(
      step2Urls,
      parseUrlsFromInput(step2InputDraft)
    );
    setData((prev) => ({ ...prev, inputUrls }));
  };

  const createSimilarUrlsModel = async (
    payload: CreateSimilarUrlsFormData
  ): Promise<void> => {
    if (!payload.inputUrls?.length) {
      throw new Error("Please provide at least one URL to create a model.");
    }

    const body: ContextualSimilarityModelPayload =
      contextualSimilarityDetailFormToPayload({
        name: payload.name,
        campaignObjective: payload.campaignObjective,
        countries: payload.countries,
        brands: payload.brands,
        keywords: payload.keywords,
        inputUrls: payload.inputUrls,
        candidateUrls: [],
        selectedUrls: [],
        deliveryDestination: "statsocial",
        category: payload.category,
        status: payload.status,
        description: payload.description,
      });

    await API.createContextualSimilarityModel(body);
  };

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      if (step === 3 && step3Status === "success") {
        void queryClient.invalidateQueries({
          queryKey: ["contextualSimilarityModels"],
        });
      }
      setStep(1);
      setStep2Urls([]);
      setStep2InputDraft("");
      setStep3Status("idle");
      setStep3ErrorMessage(null);
      setData({
        ...INITIAL_DATA,
      });
    }
    onOpenChange(newOpen);
  };

  type StringFieldKey = "name" | "campaignObjective" | "description";

  const handleInputChange =
    (key: StringFieldKey) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setData((prev) => ({ ...prev, [key]: e.target.value }));

  const handleBrandsChange = (brands: string[]) =>
    setData((prev) => ({ ...prev, brands }));

  const handleKeywordsChange = (keywords: string[]) =>
    setData((prev) => ({ ...prev, keywords }));

  const handleUrlsFromFile = async (file: File) => {
    const text = await file.text();
    const fromFile = parseUrlsFromInput(text);
    setStep2Urls((prev) => {
      const merged = mergeUniqueUrls(prev, fromFile);
      setData((d) => ({ ...d, inputUrls: merged }));
      return merged;
    });
  };

  const handleBack = () => {
    if (step === 2) {
      commitUrlsFromDraft();
      setStep(1);
      return;
    }

    if (step === 3) {
      // On error, allow user to go back to step 2 and edit URLs.
      setStep3Status("idle");
      setStep3ErrorMessage(null);
      setStep2Urls([...data.inputUrls]);
      setStep2InputDraft("");
      setStep(2);
    }
  };

  const handleNext = async () => {
    if (step === 1) {
      setStep2Urls([...data.inputUrls]);
      setStep2InputDraft("");
      setStep(2);
      return;
    }

    if (step === 2) {
      const committedUrls = mergeUniqueUrls(
        step2Urls,
        parseUrlsFromInput(step2InputDraft)
      );
      setStep(3);
      await submitCreateRequest(committedUrls);
    }
  };

  const handleRetry = async () => {
    const committedUrls = mergeUniqueUrls(
      step2Urls,
      parseUrlsFromInput(step2InputDraft)
    );
    await submitCreateRequest(committedUrls);
  };

  const submitCreateRequest = async (committedUrls: string[]) => {
    setData((prev) => ({ ...prev, inputUrls: committedUrls }));
    const payload: CreateSimilarUrlsFormData = {
      ...data,
      inputUrls: committedUrls,
    };
    setStep3Status("loading");
    setStep3ErrorMessage(null);

    try {
      await createSimilarUrlsModel(payload);
      setStep3Status("success");
    } catch (err) {
      setStep3Status("error");
      setStep3ErrorMessage(
        err instanceof Error ? err.message : "Failed to create model."
      );
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={handleClose}
      title="New Contextual Similarity Model"
      description={`Step ${step} of 3`}
      wrapperClassName={
        step === 2
          ? "min-h-[min(28rem,calc(100vh-12rem))] sm:min-h-[min(28rem,calc(100vh-12rem))]"
          : undefined
      }
      contentClassName={step === 2 ? "flex min-h-0 flex-1 flex-col" : undefined}
      footer={
        <>
          {(step !== 3 || step3Status !== "success") && (
            <Button
              variant="outline"
              onClick={() => handleClose(false)}
              type="button"
            >
              Cancel
            </Button>
          )}
          <div className="flex-1" />
          {step === 2 && (
            <Button variant="outline" onClick={handleBack} type="button">
              Back
            </Button>
          )}

          {step === 3 && step3Status === "error" && (
            <Button variant="outline" onClick={handleBack} type="button">
              Back
            </Button>
          )}

          {step === 1 && (
            <Button variant="default" onClick={handleNext} type="button">
              Next
            </Button>
          )}

          {step === 2 && (
            <Button variant="default" onClick={handleNext} type="button">
              Create
            </Button>
          )}

          {step === 3 && step3Status === "loading" && (
            <Button variant="default" disabled type="button">
              <span className="flex items-center gap-2">
                <Loader2 size={16} className="animate-spin" />
                Creating...
              </span>
            </Button>
          )}

          {step === 3 && step3Status === "success" && (
            <Button
              variant="default"
              onClick={() => handleClose(false)}
              type="button"
            >
              Confirm
            </Button>
          )}

          {step === 3 && step3Status === "error" && (
            <Button variant="default" onClick={handleRetry} type="button">
              Try Again
            </Button>
          )}
        </>
      }
    >
      {step === 1 && (
        <div className="space-y-4">
          <div className="flex gap-6">
            <div className="w-2/3 space-y-2">
              <FieldLabel
                label="Model Name"
                required
                tooltip="Name for this model"
              />
              <Input
                value={data.name}
                onChange={handleInputChange("name")}
                placeholder="Enter name"
                className=""
              />
            </div>
            <div className="w-1/3 space-y-2">
              <FieldLabel label="Category" tooltip="Category of the campaign" />
              <div className="border border-neutral-300 rounded-[0.375rem]">
                <Select
                  options={CATEGORY_OPTIONS}
                  value={
                    CATEGORY_OPTIONS.find(
                      (opt) => opt.value === data.category
                    ) ?? null
                  }
                  onChange={(opt: SelectOption | null) =>
                    setData((prev) => ({
                      ...prev,
                      category: opt?.value ?? "",
                    }))
                  }
                  placeholder="Select category..."
                  className=""
                />
              </div>
            </div>
          </div>
          <div className="flex gap-6">
            <div className="w-2/3 space-y-2">
              <FieldLabel
                label="Campaign Objective"
                tooltip="Primary campaign objective"
              />
              <Input
                value={data.campaignObjective}
                onChange={handleInputChange("campaignObjective")}
                placeholder="Enter campaign objective"
                className=""
              />
            </div>

            <div className="w-1/3 space-y-2">
              <FieldLabel label="Regions" tooltip="Target regions" />
              <div className="border border-neutral-300 rounded-[0.375rem]">
                <Select
                  options={regionSelectOptions}
                  getOptionValue={(o: RegionSelectOption) => o.value}
                  value={findRegionSelectValue(
                    data.countries,
                    regionSelectOptions
                  )}
                  onChange={(opt: RegionSelectOption | null) =>
                    setData((prev) => ({
                      ...prev,
                      countries: opt ? [...opt.codes] : [],
                    }))
                  }
                  placeholder="Select regions..."
                  className=""
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <FieldLabel
              label="Brand Mentions"
              required
              tooltip="Brand terms to include"
            />
            <TagInput
              value={data.brands}
              onChange={handleBrandsChange}
              placeholder="Type and press Enter to add"
              ariaLabel="Brand Mentions"
            />
          </div>

          <div className="space-y-2">
            <FieldLabel
              label="Keywords for Contextual Expansion"
              tooltip="Keywords used for contextual expansion"
            />
            <TagInput
              value={data.keywords}
              onChange={handleKeywordsChange}
              placeholder="Type and press Enter to add"
              ariaLabel="Keywords for Contextual Expansion"
            />
          </div>
        </div>
      )}

      {step === 2 && (
        <SimilarUrlsStep
          urls={step2Urls}
          inputDraft={step2InputDraft}
          onUrlsChange={setStep2Urls}
          onInputDraftChange={setStep2InputDraft}
          onUrlsFromFile={handleUrlsFromFile}
        />
      )}

      {step === 3 && (
        <div className="rounded-lg bg-white p-6">
          {step3Status === "loading" && (
            <div className="flex flex-col items-center text-center gap-3">
              <Loader2 className="animate-spin text-royal" size={36} />
              <p className="font-semibold text-neutral-100">Creating model…</p>
              <p className="text-sm text-neutral-300">
                Submitting your request and preparing the URLs.
              </p>
            </div>
          )}

          {step3Status === "success" && (
            <div className="flex flex-col items-center text-center gap-4">
              <div className="rounded-full bg-mint/20 p-3">
                <CheckCircle className="text-mint w-7 h-7" />
              </div>
              <p className="text-h4 sb">Model created!</p>
              <div className="flex items-center gap-2 text-sm text-neutral-300">
                <Clock size={16} className="text-neutral-300" />
                <span>Your model will be processed within 2 hours.</span>
              </div>

              <div className="w-full rounded-lg border border-royal/30 bg-royal/5 px-4 py-3 text-sm text-royal">
                <p className="text-neutral-100">
                  You’ll receive a notification once your model is complete.
                </p>
                <p className="text-neutral-300 mt-1">
                  You can track the progress in your Contextual Similarity
                  dashboard.
                </p>
              </div>
            </div>
          )}

          {step3Status === "error" && (
            <div className="flex flex-col items-center text-center gap-3">
              <AlertTriangle className="text-error w-7 h-7" />
              <p className="font-semibold text-neutral-100">
                Something went wrong
              </p>
              <p className="text-sm text-neutral-300">
                {step3ErrorMessage || "Failed to create model."}
              </p>
              <p className="text-xs text-neutral-300 mt-1">
                You can go back and try again.
              </p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
