import type { ContextualSimilarityStatus } from "@/models/ContextualSimilarityModel";
import type { StatusIntent } from "@/components/StatusBadge";

/** Contextual Similarity model statuses → chip intent. */
export function contextualSimilarityStatusToIntent(
  status: ContextualSimilarityStatus | string | undefined | null
): StatusIntent {
  if (status == null || status === "") return "unknown";

  const s = status as ContextualSimilarityStatus;

  if (s === "draft") return "idle";
  if (["archived"].includes(s)) return "inactive";
  if (["invalid", "size_low", "deleted"].includes(s)) return "needsAttention";
  if (
    [
      "submitted for processing",
      "processing",
      "submitted for delivery",
    ].includes(s)
  ) {
    return "inProgress";
  }
  if (["processed", "delivered"].includes(s)) return "succeeded";
  return "unknown";
}

/** Audience delivery card / conversation audience-delivery tab statuses. */
export function audienceDeliveryStatusToIntent(
  status: string | undefined | null
): StatusIntent {
  if (status == null || status === "") return "idle";

  const normalized = status.toLowerCase();

  if (normalized === "draft") return "idle";
  /** Background / pipeline; “approved” is ready for user action → succeeded. */
  if (normalized === "submitted") return "inProgress";
  if (normalized === "approved") return "succeeded";
  if (normalized === "processed") return "succeeded";
  if (normalized === "archived") return "inactive";
  if (normalized === "deleted") return "needsAttention";
  return "unknown";
}

/** Taxonomy / conversation delivery record (`active` | `archived`). */
export function conversationDeliveryStatusToIntent(
  status: string | undefined | null
): StatusIntent {
  if (status == null || status === "") return "unknown";
  const normalized = status.toLowerCase();
  if (normalized === "active") return "succeeded";
  if (normalized === "archived") return "inactive";
  return "unknown";
}

/**
 * Dataset history / list status strings (freeform from API).
 * Maps common values; unknown strings use **unknown** intent.
 */
function normalizeDatasetStatusKey(raw: string): string {
  return raw.toLowerCase().trim().replace(/[\s-]+/g, "_");
}

export function datasetStatusToIntent(status: string | undefined | null): StatusIntent {
  if (status == null || status === "") return "unknown";

  const key = normalizeDatasetStatusKey(String(status));

  if (["draft", "pending", "idle", "received", "queued"].includes(key)) {
    return "idle";
  }
  /** System / pipeline work — not “ready for user action”. */
  if (
    [
      "processing",
      "running",
      "in_progress",
      "uploading",
      "submitted",
    ].includes(key)
  ) {
    return "inProgress";
  }
  if (
    [
      "processed",
      "completed",
      "complete",
      "success",
      "ready",
      "active",
      "done",
      "approved",
      "models_scored",
    ].includes(key)
  ) {
    return "succeeded";
  }
  if (
    [
      "failed",
      "error",
      "invalid",
      "invalid_input_data",
      "rejected",
      "deleted",
      "cancelled",
      "canceled",
    ].includes(key)
  ) {
    return "needsAttention";
  }
  if (["archived", "inactive"].includes(key)) return "inactive";

  return "unknown";
}
