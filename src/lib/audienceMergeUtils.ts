import { Audience, AudienceFilters, CustomAttributeFilter } from "@/models/Audience";

export interface MergePreview {
  newKeywords: string[];
  newFilters: AudienceFilters;
  newPredictors: string[];
}

/**
 * Calculates merge preview by comparing current and taxonomy audiences.
 * Returns only the NEW keywords, predictors, and filters that don't exist in the current audience.
 *
 * @param currentAudience - The current conversation's audience
 * @param taxonomyAudience - The taxonomy audience to merge from
 * @returns Object containing new keywords, predictors, and new filters to be added
 */
export function calculateMergePreview(
  currentAudience: Audience,
  taxonomyAudience: Audience
): MergePreview {
  const currentKeywords = new Set(currentAudience.keywords || []);
  const taxonomyKeywords = taxonomyAudience.keywords || [];
  const newKeywords = taxonomyKeywords.filter(
    (keyword) => !currentKeywords.has(keyword)
  );

  const currentPredictors = new Set(currentAudience.predictors || []);
  const taxonomyPredictors = taxonomyAudience.predictors || [];
  const newPredictors = taxonomyPredictors.filter(
    (predictor) => !currentPredictors.has(predictor)
  );

  const currentFilters = currentAudience.filters || {};
  const taxonomyFilters = taxonomyAudience.filters || {};

  const newFilters: AudienceFilters = {};

  Object.entries(taxonomyFilters).forEach(([filterKey, filterValues]) => {
    if (filterKey === "custom_attributes") {
      const currentCustomAttrs = (currentFilters.custom_attributes ||
        []) as CustomAttributeFilter[];
      const taxonomyCustomAttrs = filterValues as CustomAttributeFilter[];
      const currentKeys = new Set(
        currentCustomAttrs.map((attr) => attr.key)
      );
      const newCustomAttrs = taxonomyCustomAttrs.filter(
        (attr) => !currentKeys.has(attr.key)
      );
      if (newCustomAttrs.length > 0) {
        newFilters.custom_attributes = newCustomAttrs;
      }
    } else {
      const currentValues = new Set(
        (currentFilters[filterKey] || []) as string[]
      );
      const newValues = (filterValues as string[]).filter(
        (value) => !currentValues.has(value)
      );
      if (newValues.length > 0) {
        newFilters[filterKey] = newValues;
      }
    }
  });

  return {
    newKeywords,
    newFilters,
    newPredictors,
  };
}
