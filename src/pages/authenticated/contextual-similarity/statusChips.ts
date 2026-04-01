import type { ContextualSimilarityStatus } from "@/models/ContextualSimilarityModel";

export function getContextualSimilarityStatusChipClass(
  status: ContextualSimilarityStatus
): string {
  if (status === "draft") {
    return "bg-neutral-200/25 text-neutral-100 border border-neutral-300";
  }
  if (["archived", "invalid", "size_low"].includes(status)) {
    return "bg-red-100/40 text-red-800 border border-red-300";
  }
  if (
    [
      "submitted for processing",
      "processing",
      "submitted for delivery",
    ].includes(status)
  ) {
    return "bg-yellow-100/30 text-yellow-800 border border-yellow-400";
  }
  if (["processed", "delivered"].includes(status)) {
    return "bg-mint/25 text-emerald-800 border border-mint";
  }
  return "bg-neutral-200/50 text-neutral-600 border border-neutral-400";
}
