export type CandidateUrlItem = {
  canonicalUrl: string;
  score: number;
  users: number;
  usersPct: number;
  events: number;
  eventsPct: number;
};

export type ContextualSimilarityStatus =
  | "draft"
  | "submitted for processing"
  | "processing"
  | "processed"
  | "submitted for delivery"
  | "delivered"
  | "invalid"
  | "size_low"
  | "archived";

export type ContextualSimilarityModel = {
  id?: string;
  _id?: string;
  brands: string[];
  category: string;
  campaignObjective: string;
  candidateUrls: CandidateUrlItem[];
  countries: string[];
  deliveryDestination?: string;
  description: string;
  inputUrls: string[];
  keywords: string[];
  name: string;
  selectedUrls: string[];
  status: ContextualSimilarityStatus;
};

/** Payload for create / update (no id). */
export type ContextualSimilarityModelPayload = Omit<
  ContextualSimilarityModel,
  "id" | "_id"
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
    description: form.description,
    inputUrls: form.inputUrls,
    keywords: form.keywords,
    name: form.name,
    selectedUrls: form.selectedUrls,
    status: form.status,
    ...overrides,
  };
}
