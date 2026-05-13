import { AlertTriangle } from "lucide-react";

import Button from "@/components/ui/ShadcnButton";

const SUPPORT_EMAIL = "onlinemeasurement@predactiv.com";

const suggestions = [
  "Selecting more candidate urls",
  "Adding more reference URLs",
  "Keep your reference URLs focused on a single theme",
] as const;

export function DeliveryDetailsSizeLowEmptyState({
  onCloneSimilarUrl,
}: {
  onCloneSimilarUrl: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-xl border bg-white px-8 py-10 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100">
            <AlertTriangle
              className="h-7 w-7 text-amber-600"
              strokeWidth={2}
              aria-hidden
            />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-neutral-100">
            Expand your audience
          </h2>
          <p className="mt-3 text-sm text-neutral-200 leading-relaxed">
            Your selected URLs currently generate a very small audience. This
            may limit delivery and performance.
          </p>
          <p className="mt-4 text-sm text-neutral-200 leading-relaxed">
            To improve results, submit a new model and try:
          </p>
          <ul className="mt-4 list-inside list-disc space-y-2 text-left text-sm text-neutral-200 marker:text-royal">
            {suggestions.map((line) => (
              <li key={line} className="pl-1">
                {line}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p className="text-center text-xs text-neutral-200 sm:text-left">
            Need help? Contact support at{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="font-medium text-royal underline underline-offset-2 hover:text-royal-100"
            >
              {SUPPORT_EMAIL}
            </a>
          </p>
          <Button
            type="button"
            className="shrink-0 self-end sm:self-auto"
            onClick={onCloneSimilarUrl}
          >
            Clone this model
          </Button>
        </div>
      </div>
    </div>
  );
}
