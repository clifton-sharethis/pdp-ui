import type { LookalikeModelV2Status } from "@/models/LookalikeModelV2";
import type { ContextualSimilarityModelStatus } from "@/models/ContextualSimilarityModel";
import type { StatusIntent } from "@/components/StatusBadge";
import type {
  ContextualSimilarityDeliveryStatus,
  ContextualSimilarityInsightsStatus,
} from "@/models/ContextualSimilarityModel";

/** Contextual Similarity model statuses → chip intent. */
export function contextualSimilarityModelStatusToIntent(
  status: ContextualSimilarityModelStatus | string | undefined | null
): StatusIntent {
  if (status == null) return "unknown";
  const key = String(status).trim().toLowerCase();
  if (!key) return "unknown";

  if (key === "draft") return "idle";
  if (key === "archived") return "inactive";
  if (["invalid", "size_low", "deleted", "error"].includes(key)) {
    return "needsAttention";
  }
  if (["submitted", "processing"].includes(key)) {
    return "inProgress";
  }
  if (["processed"].includes(key)) return "succeeded";
  return "unknown";
}

/** Alias for imports developed in parallel in dev (e.g. home / recent activity feeds).
 * DEPRECATED: to be cleaned up later, can't be removed yet because it's used in the home / recent activity feeds. which is not part of this task, fixing it would demand homepage work to be part of contextual release.
 */
export const contextualSimilarityStatusToIntent =
  contextualSimilarityModelStatusToIntent;

export function contextualSimilarityDeliveryStatusToIntent(
  status: ContextualSimilarityDeliveryStatus | string | undefined | null
): StatusIntent {
  if (status == null || status === "") return "unknown";
  const key = String(status).trim().toLowerCase();
  if (!key) return "unknown";
  if (key === "approved") return "succeeded";
  if (key === "processing") return "inProgress";
  if (key === "processed") return "succeeded";
  return "unknown";
}

export function contextualSimilarityInsightsStatusToIntent(
  status: ContextualSimilarityInsightsStatus | string | undefined | null
): StatusIntent {
  if (status == null || status === "") return "unknown";
  const key = String(status).trim().toLowerCase();
  if (!key) return "unknown";
  if (key === "submitted") return "inProgress";
  if (key === "processing") return "inProgress";
  if (key === "processed") return "succeeded";
  if (key === "error") return "needsAttention";
  return "unknown";
}

/** Lookalike Model v2 statuses → chip intent. */
export function lookalikeModelV2StatusToIntent(
  status: LookalikeModelV2Status | string | undefined | null
): StatusIntent {
  if (status == null) return "unknown";
  const key = String(status).trim().toLowerCase();
  if (!key) return "unknown";
  if (key === "created") return "idle";
  if (key === "processing") return "inProgress";
  if (key === "models_scored") return "succeeded";
  if (key === "deleting") return "inProgress";
  if (key === "deleted") return "inactive";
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
  return raw
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");
}

export function datasetStatusToIntent(
  status: string | undefined | null
): StatusIntent {
  if (status == null || status === "") return "unknown";

  const key = normalizeDatasetStatusKey(String(status));

  if (["draft", "pending", "idle", "received", "queued"].includes(key)) {
    return "idle";
  }
  /** System / pipeline work — not “ready for user action”. */
  if (
    ["processing", "running", "in_progress", "uploading", "submitted"].includes(
      key
    )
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
