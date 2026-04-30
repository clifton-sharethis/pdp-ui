import { ArrowRight, Lightbulb } from "lucide-react";

const SUPPORT_EMAIL = "onlinemeasurement@predactiv.com";

const reasons = [
  "The provided URLs are not accessible (e.g., behind login)",
  "There are too few URLs to analyze",
  "No relevant matches exist within the 30 days lookback window",
] as const;

/**
 * Shown on the Candidate URLs tab when processing completed with status `invalid`
 * (no useful candidate URLs returned).
 */
export function CandidateUrlsInvalidEmptyState() {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-xl border px-8 py-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
          <Lightbulb
            className="h-7 w-7 text-red-600"
            strokeWidth={2}
            aria-hidden
          />
        </div>
        <h2 className="mt-5 text-lg font-semibold text-neutral-100">
          Add more Reference URLs
        </h2>
        <p className="mt-3 text-sm text-neutral-200 leading-relaxed">
          We couldn&apos;t find matching candidate URLs based on your input.
          This may happen if:
        </p>
        <ul className="mt-4 list-inside list-disc space-y-2 text-left text-sm text-neutral-200 marker:text-royal">
          {reasons.map((line) => (
            <li key={line} className="pl-1">
              {line}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm font-semibold text-neutral-100">
          To continue, try:
        </p>
        <div className="mt-3 flex items-start justify-center gap-2 text-sm">
          <ArrowRight
            className="mt-0.5 h-4 w-4 shrink-0 text-royal"
            strokeWidth={2}
            aria-hidden
          />
          <span className="text-left text-neutral-200">
            Adding more high-quality, publicly accessible URLs
          </span>
        </div>
        <p className="mt-8 text-xs text-neutral-200">
          Need help? Contact support at{" "}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-medium text-royal underline underline-offset-2 hover:text-royal-100"
          >
            {SUPPORT_EMAIL}
          </a>
        </p>
      </div>
    </div>
  );
}
