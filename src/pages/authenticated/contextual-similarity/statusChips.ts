import type { ContextualSimilarityStatus } from "@/models/ContextualSimilarityModel";

export function getContextualSimilarityStatusChipClass(
  status: ContextualSimilarityStatus
): string {
  if (status === "draft") {
    return "bg-neutral-200/50 text-neutral-600 border border-neutral-300";
  }
  if (
    status === "submitted for processing" ||
    status === "submitted for delivery"
  ) {
    return "bg-yellow-100/30 text-yellow-800 border border-yellow-700/30";
  }
  if (status === "processed" || status === "processing") {
    return "bg-mint/25 text-emerald-800 border border-mint/40";
  }
  if (status === "delivered") {
    return "bg-purple-100/40 text-purple-800 border border-purple-400";
  }
  if (status === "invalid" || status === "size_low") {
    return "bg-red-100/40 text-red-800 border border-red-300";
  }
  if (status === "archived") {
    return "bg-neutral-100 text-neutral-500 border border-neutral-300";
  }
  return "bg-neutral-200/50 text-neutral-600 border border-neutral-300";
}
