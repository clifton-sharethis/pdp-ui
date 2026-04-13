import {
  CheckCircle2,
  ChevronRight,
  Clock,
  CloudUpload,
  Loader2,
  Search,
  Users,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import ErrorMessage from "@/components/ErrorMessage";
import { Input } from "@/components/Input";
import Modal from "@/components/Modal";
import Select from "@/components/Select";
import Button from "@/components/ui/ShadcnButton";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { API } from "@/lib/services/api";
import {
  contextualSimilarityDetailFormToPayload,
  type ContextualSimilarityDetailForm,
} from "@/models/ContextualSimilarityModel";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";

import {
  buildContextualSimilarityNamePrefix,
  DELIVERY_DESTINATION_OPTIONS,
} from "./deliveryConstants";

type SelectOption = { label: string; value: string };

type Props = {
  modelId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: ContextualSimilarityDetailForm;
  setForm: React.Dispatch<
    React.SetStateAction<ContextualSimilarityDetailForm | null>
  >;
};

type ViewState = "form" | "loading" | "success";

export function ContextualSimilarityDeliveryModal({
  modelId,
  open,
  onOpenChange,
  form,
  setForm,
}: Props) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: orgData } = useCurrentOrganization();
  const orgName = orgData?.organization?.name ?? "Organization";

  const namePrefix = useMemo(
    () => buildContextualSimilarityNamePrefix(orgName),
    [orgName]
  );

  const selectedUserCount = useMemo(() => {
    const selectedSet = new Set(form.selectedUrls);
    return form.candidateUrls
      .filter((r) => selectedSet.has(r.canonicalUrl))
      .reduce((acc, r) => acc + r.users, 0);
  }, [form.candidateUrls, form.selectedUrls]);

  const [nameError, setNameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [view, setView] = useState<ViewState>("form");

  const close = () => {
    setView("form");
    setNameError(null);
    onOpenChange(false);
  };

  const handleConfirm = async () => {
    const trimmed = form.name.trim();
    if (!trimmed) {
      setNameError("This field is required");
      return;
    }

    setNameError(null);
    setIsSubmitting(true);
    setView("loading");

    try {
      const fullName = trimmed.startsWith(namePrefix)
        ? trimmed
        : `${namePrefix}${trimmed}`;
      const nextForm: ContextualSimilarityDetailForm = {
        ...form,
        name: fullName,
        status: "submitted for delivery",
        statsocialDelivery: { status: "approved" },
      };
      const payload = contextualSimilarityDetailFormToPayload(nextForm);

      setForm((prev) => (prev ? nextForm : prev));
      await API.updateContextualSimilarityModel(modelId, payload);
      await queryClient.invalidateQueries({
        queryKey: ["contextualSimilarityModel", modelId],
      });
      await new Promise((r) => setTimeout(r, 1200));
      toast.success("Delivery request submitted");
      setView("success");
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error("Delivery submission failed", e);
      toast.error("Failed to submit delivery. Please try again.");
      setView("form");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
      wrapperClassName="max-w-2xl"
      contentClassName="flex flex-col gap-4"
      title="Delivery"
      titleAppend={
        <span className="ml-3 inline-flex flex-wrap items-center gap-2 text-base font-normal text-royal">
          <Users size={18} className="text-royal" aria-hidden />
          <span>
            Estimated Size:{" "}
            <span className="font-semibold text-royal">
              {formatHumanReadableNumber(selectedUserCount)}
            </span>
          </span>
        </span>
      }
      footer={
        view === "form" ? (
          <>
            <Button
              type="button"
              variant="ghost"
              className="mr-auto"
              disabled={isSubmitting}
              onClick={close}
            >
              Back
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              loading={isSubmitting}
            >
              Confirm
            </Button>
          </>
        ) : view === "success" ? (
          <Button
            type="button"
            onClick={() => {
              close();
              navigate("/contextual-similarity");
            }}
          >
            Confirm
          </Button>
        ) : null
      }
    >
      {view === "loading" ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 py-10">
          <Loader2 className="h-10 w-10 animate-spin text-royal" />
          <div className="text-base font-semibold text-neutral-100">
            Submitting delivery…
          </div>
          <div className="text-sm text-neutral-300">
            This may take a moment.
          </div>
        </div>
      ) : view === "success" ? (
        <div className="flex flex-col items-center gap-6 py-6">
          <div className="relative">
            <div className="h-16 w-16 rounded-full bg-mint/20" />
            <div className="absolute inset-0 grid place-items-center">
              <CheckCircle2 className="h-10 w-10 text-mint" />
            </div>
          </div>

          <div className="text-center space-y-2">
            <div className="text-h4 sb text-neutral-100">
              Delivery Submitted!
            </div>
            <div className="flex items-center justify-center gap-2 text-sm text-neutral-300">
              <Clock className="h-4 w-4" />
              <span>Your delivery will be processed within 2 hours.</span>
            </div>
          </div>

          <div
            className="flex w-full max-w-xl items-start justify-center gap-1 sm:gap-2"
            role="list"
            aria-label="Delivery progress"
          >
            <div
              className="flex min-w-0 flex-1 basis-0 flex-col items-center gap-2 text-center"
              role="listitem"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mint/20">
                <CheckCircle2 className="h-5 w-5 text-mint" aria-hidden />
              </div>
              <div className="w-full text-xs font-semibold leading-tight text-mint">
                Submit Delivery
              </div>
            </div>
            <div
              className="flex shrink-0 items-center justify-center pt-1"
              aria-hidden
            >
              <ChevronRight
                className="h-8 w-8 text-neutral-300"
                strokeWidth={2.25}
              />
            </div>
            <div
              className="flex min-w-0 flex-1 basis-0 flex-col items-center gap-2 text-center"
              role="listitem"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mint/20">
                <Search className="h-5 w-5 text-mint" aria-hidden />
              </div>
              <div className="w-full text-xs font-semibold leading-tight text-mint">
                Finding URLs
              </div>
            </div>
            <div
              className="flex shrink-0 items-center justify-center pt-1"
              aria-hidden
            >
              <ChevronRight
                className="h-8 w-8 text-neutral-300"
                strokeWidth={2.25}
              />
            </div>
            <div
              className="flex min-w-0 flex-1 basis-0 flex-col items-center gap-2 text-center"
              role="listitem"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-royal/10">
                <CloudUpload className="h-5 w-5 text-royal" aria-hidden />
              </div>
              <div className="w-full text-xs font-semibold leading-tight text-royal">
                Delivering
              </div>
            </div>
          </div>

          <div className="w-full rounded-xl border border-royal/20 bg-royal/5 px-4 py-3 text-sm text-royal">
            You’ll receive a notification once your Similar URL is delivered.
            You can track progress in your Contextual Similarity dashboard.
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-2">
            <span className="text-small sb">
              Similar URL Name <span className="text-red-500">*</span>
            </span>

            <div className="flex flex-col gap-1">
              <div
                className="flex h-10 max-w-full items-center whitespace-nowrap rounded-md border border-gray-400 bg-white px-3 py-1 text-sm text-black"
                title={namePrefix}
              >
                <span className="truncate">{namePrefix}</span>
              </div>
              <Input
                type="text"
                className="min-w-[12rem] flex-1"
                placeholder="Enter name"
                value={form.name}
                onChange={(e) => {
                  setForm((prev) =>
                    prev ? { ...prev, name: e.target.value } : prev
                  );
                  if (nameError) setNameError(null);
                }}
                aria-label="Similar URL name"
                aria-required
              />
            </div>

            {nameError !== null && <ErrorMessage>{nameError}</ErrorMessage>}
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-small sb">Campaign Objective</span>
            <Input
              type="text"
              value={form.campaignObjective}
              onChange={(e) =>
                setForm((prev) =>
                  prev ? { ...prev, campaignObjective: e.target.value } : prev
                )
              }
            />
          </label>

          <div className="space-y-2">
            <div className="space-y-1">
              <div className="text-small sb">Delivery Destination</div>
              <div className="text-xs text-neutral-400">
                Your updates will be available the next day.
              </div>
              <div className="text-xs text-neutral-400">
                This delivery is a one-time operation.
              </div>
            </div>

            <div className="border border-neutral-300 rounded-[0.375rem]">
              <Select
                options={DELIVERY_DESTINATION_OPTIONS}
                value={
                  DELIVERY_DESTINATION_OPTIONS.find(
                    (o) => o.value === form.deliveryDestination
                  ) ?? DELIVERY_DESTINATION_OPTIONS[0]
                }
                onChange={(opt: SelectOption | null) => {
                  if (!opt) return;
                  setForm((prev) =>
                    prev ? { ...prev, deliveryDestination: opt.value } : prev
                  );
                }}
                placeholder="Select destination..."
                className="w-full"
              />
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
