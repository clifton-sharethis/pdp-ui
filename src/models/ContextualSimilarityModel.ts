/**
 * Types for Contextual Similarity models (API + detail form).
 *
 * Order: URL / scoring row → status enums → delivery artifacts → nested API
 * objects → document shape → payloads → form → mappers.
 */

import type { InsightEntry } from "@/stores/use-insights-store";

export type CandidateUrlItem = {
  canonicalUrl: string;
  score: number;
  users: number;
  usersPct: number;
  events: number;
  eventsPct: number;
};

/** Main document lifecycle (model pipeline). */
export type ContextualSimilarityModelStatus =
  | "submitted"
  | "processing"
  | "processed"
  | "error"
  | "draft"
  | "invalid"
  | "size_low"
  | "deleted";

/** StatSocial delivery sub-pipeline. */
export type ContextualSimilarityDeliveryStatus =
  | "approved"
  | "processing"
  | "processed";

/** Insights / data-source sub-pipeline. */
export type ContextualSimilarityInsightsStatus =
  | "submitted"
  | "processing"
  | "processed"
  | "error";

export type ContextualSimilarityDeliverySize = {
  target?: number;
  insight?: number;
};

export type ContextualSimilarityDeliveryPath = {
  target?: string;
  insight?: string;
};

/** Read-only delivery metadata (under `statsocialDelivery` from API). */
export type ContextualSimilarityDeliveryDetails = {
  deliveryDate?: string;
  deliverySize?: ContextualSimilarityDeliverySize;
  deliveryPath?: ContextualSimilarityDeliveryPath;
};

export type StatsocialDelivery = {
  status?: ContextualSimilarityDeliveryStatus | string;
  deliveryDetails?: ContextualSimilarityDeliveryDetails;
};

/** Insights readiness / processing (from API). */
export type ContextualSimilarityDataSource = {
  status?: ContextualSimilarityInsightsStatus | string;
};

export type ContextualSimilarityModel = {
  id?: string;
  _id?: string;
  name: string;
  description: string;
  category: string;
  campaignObjective: string;
  brands: string[];
  keywords: string[];
  countries: string[];
  inputUrls: string[];
  candidateUrls: CandidateUrlItem[];
  selectedUrls: string[];
  status: ContextualSimilarityModelStatus;
  deliveryDestination?: string;
  statsocialDelivery?: StatsocialDelivery;
  dataSource?: ContextualSimilarityDataSource;
  /** List endpoint only; not sent on create/update. */
  createdBy?: string | { email?: string; name?: string };
  /** List endpoint only; not sent on create/update. */
  updatedAt?: string;
  /** Per-org insights: { [orgId]: InsightEntry[] }. Presence in the array means the chart is visible. */
  insights?: Record<string, InsightEntry[]>;
};

/**
 * Create / update body. Omits server-owned and read-only list fields.
 * Nested `statsocialDelivery.deliveryDetails` is API-only; clients typically
 * send `statsocialDelivery.status` (e.g. approved) when starting delivery.
 */
export type ContextualSimilarityModelPayload = Omit<
  ContextualSimilarityModel,
  "id" | "_id" | "dataSource" | "createdBy" | "updatedAt"
>;

/** Editable detail view state (includes read-only `dataSource` from GET). */
export type ContextualSimilarityDetailForm = {
  name: string;
  description: string;
  category: string;
  campaignObjective: string;
  brands: string[];
  keywords: string[];
  countries: string[];
  inputUrls: string[];
  candidateUrls: CandidateUrlItem[];
  selectedUrls: string[];
  status: ContextualSimilarityModelStatus;
  deliveryDestination: string;
  statsocialDelivery?: StatsocialDelivery;
  dataSource?: ContextualSimilarityDataSource;
};

export function contextualSimilarityModelToDetailForm(
  model: ContextualSimilarityModel,
  categoryOptions: { label: string; value: string }[]
): ContextualSimilarityDetailForm {
  const category = model.category ?? categoryOptions[0]?.value ?? "";

  return {
    name: model.name ?? "",
    description: model.description ?? "",
    category,
    campaignObjective: model.campaignObjective ?? "",
    brands: model.brands ?? [],
    keywords: model.keywords ?? [],
    countries: (model.countries ?? []).map((c) => c.trim()).filter(Boolean),
    inputUrls: model.inputUrls ?? [],
    candidateUrls: model.candidateUrls ?? [],
    selectedUrls: model.selectedUrls ?? [],
    status: model.status,
    deliveryDestination: model.deliveryDestination ?? "StatSocial",
    statsocialDelivery: model.statsocialDelivery,
    dataSource: model.dataSource,
  };
}

export function contextualSimilarityDetailFormToPayload(
  form: ContextualSimilarityDetailForm,
  overrides?: Partial<ContextualSimilarityModelPayload>
): ContextualSimilarityModelPayload {
  return {
    name: form.name,
    description: form.description,
    category: form.category,
    campaignObjective: form.campaignObjective,
    brands: form.brands,
    keywords: form.keywords,
    countries: form.countries,
    inputUrls: form.inputUrls,
    candidateUrls: form.candidateUrls,
    selectedUrls: form.selectedUrls,
    status: form.status,
    deliveryDestination: form.deliveryDestination,
    statsocialDelivery: form.statsocialDelivery,
    ...overrides,
  };
}
