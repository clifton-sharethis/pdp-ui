import { z } from "zod";

export type CandidateUrlItem = {
  canonicalUrl: string;
  score: number;
  users: number;
  usersPct: number;
  events: number;
  eventsPct: number;
};

/**
 * Model status (new pipeline).
 * Keep legacy values in the union for backwards compatibility with older API data.
 */
export type ContextualSimilarityStatus =
  | "submitted"
  | "processing"
  | "processed"
  | "error"
  | "draft"
  | "submitted for processing"
  | "submitted for delivery"
  | "delivered"
  | "invalid"
  | "size_low"
  | "archived"
  | "deleted";

export type ContextualSimilarityDeliveryStatus =
  | "approved"
  | "processing"
  | "processed"
  | "delivered";

export type ContextualSimilarityInsightsStatus =
  | "submitted"
  | "processing"
  | "processed"
  | "error";

/** Nested counts for target vs insight delivery (e.g. HEM). */
export type ContextualSimilarityDeliverySize = {
  target?: number;
  insight?: number;
};

/** Storage paths for target vs insight artifacts. */
export type ContextualSimilarityDeliveryPath = {
  target?: string;
  insight?: string;
};

/** Persisted delivery metadata (camelCase in app; API may send snake_case). */
export type ContextualSimilarityDeliveryDetails = {
  /** Unix ms or ISO string from API */
  deliveryDate?: number | string;
  deliverySize?: ContextualSimilarityDeliverySize;
  deliveryPath?: ContextualSimilarityDeliveryPath;
};

export const contextualSimilarityDeliverySizeSchema = z.object({
  target: z.number().optional(),
  insight: z.number().optional(),
});

export const contextualSimilarityDeliveryPathSchema = z.object({
  target: z.string().optional(),
  insight: z.string().optional(),
});

export const contextualSimilarityDeliveryDetailsSchema = z.object({
  deliveryDate: z.union([z.number(), z.string()]).optional(),
  deliverySize: contextualSimilarityDeliverySizeSchema.optional(),
  deliveryPath: contextualSimilarityDeliveryPathSchema.optional(),
});

/** StatSocial delivery sub-object on contextual similarity models. */
export type StatsocialDelivery = {
  status?: ContextualSimilarityDeliveryStatus | string;
};

export const statsocialDeliverySchema = z
  .object({
    status: z.string().optional(),
  })
  .passthrough();

export type ContextualSimilarityDataSource = {
  status?: ContextualSimilarityInsightsStatus | string;
};

export type ContextualSimilarityModel = {
  id?: string;
  _id?: string;
  brands: string[];
  category: string;
  campaignObjective: string;
  candidateUrls: CandidateUrlItem[];
  countries: string[];
  deliveryDestination?: string;
  /** Set when delivery completes or is submitted (shape from API). */
  deliveryDetails?: ContextualSimilarityDeliveryDetails;
  statsocialDelivery?: StatsocialDelivery;
  dataSource?: ContextualSimilarityDataSource;
  description: string;
  inputUrls: string[];
  keywords: string[];
  name: string;
  selectedUrls: string[];
  status: ContextualSimilarityStatus;
};

/**
 * Payload for create / update (no id).
 * `deliveryDetails` is API-only (returned on GET); never sent from the client.
 */
export type ContextualSimilarityModelPayload = Omit<
  ContextualSimilarityModel,
  "id" | "_id" | "deliveryDetails" | "dataSource"
>;

/** UI form state. */
export type ContextualSimilarityDetailForm = {
  name: string;
  campaignObjective: string;
  countries: string[];
  brands: string[];
  keywords: string[];
  inputUrls: string[];
  candidateUrls: CandidateUrlItem[];
  selectedUrls: string[];
  deliveryDestination: string;
  deliveryDetails?: ContextualSimilarityDeliveryDetails;
  statsocialDelivery?: StatsocialDelivery;
  dataSource?: ContextualSimilarityDataSource;
  category: string;
  status: ContextualSimilarityStatus;
  description: string;
};

export function contextualSimilarityModelToDetailForm(
  model: ContextualSimilarityModel,
  categoryOptions: { label: string; value: string }[]
): ContextualSimilarityDetailForm {
  const category = model.category ?? categoryOptions[0]?.value ?? "";

  return {
    name: model.name ?? "",
    campaignObjective: model.campaignObjective ?? "",
    countries: (model.countries ?? []).map((c) => c.trim()).filter(Boolean),
    brands: model.brands ?? [],
    keywords: model.keywords ?? [],
    inputUrls: model.inputUrls ?? [],
    candidateUrls: model.candidateUrls ?? [],
    selectedUrls: model.selectedUrls ?? [],
    deliveryDestination: model.deliveryDestination ?? "StatSocial",
    deliveryDetails: model.deliveryDetails,
    statsocialDelivery: model.statsocialDelivery,
    dataSource: model.dataSource,
    category,
    status: model.status ?? "",
    description: model.description ?? "",
  };
}

export function contextualSimilarityDetailFormToPayload(
  form: ContextualSimilarityDetailForm,
  overrides?: Partial<ContextualSimilarityModelPayload>
): ContextualSimilarityModelPayload {
  return {
    brands: form.brands,
    category: form.category,
    campaignObjective: form.campaignObjective,
    candidateUrls: form.candidateUrls,
    countries: form.countries,
    deliveryDestination: form.deliveryDestination,
    statsocialDelivery: form.statsocialDelivery,
    description: form.description,
    inputUrls: form.inputUrls,
    keywords: form.keywords,
    name: form.name,
    selectedUrls: form.selectedUrls,
    status: form.status,
    ...overrides,
  };
}
