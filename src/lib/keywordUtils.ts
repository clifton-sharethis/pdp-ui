import React from "react";

/**
 * Prettifies a keyword string by applying proper capitalization and formatting.
 *
 * Rules:
 * - Converts underscores and spaces to single spaces
 * - Applies title case with smart handling for:
 *   - Articles, prepositions, and conjunctions (kept lowercase unless first word)
 *   - All-caps abbreviations (preserved as-is)
 *   - Words with internal capitalization like "iPhone" (preserved)
 *   - Slashes (each part capitalized separately)
 *
 * @param value - The keyword to prettify
 * @returns The prettified keyword as a string
 *
 * @example
 * prettifyKeyword("online_shopping") // "Online Shopping"
 * prettifyKeyword("best_deals_for_the_home") // "Best Deals for the Home"
 * prettifyKeyword("iphone_and_android") // "iPhone and Android"
 * prettifyKeyword("USA_travel") // "USA Travel"
 */
export const prettifyKeyword = (value: React.ReactNode): React.ReactNode => {
  if (typeof value !== "string") return value;

  // Words that should remain lowercase (except when first word)
  const lowercaseWords = new Set([
    "a",
    "an",
    "and",
    "as",
    "at",
    "but",
    "by",
    "for",
    "if",
    "in",
    "nor",
    "of",
    "on",
    "or",
    "so",
    "the",
    "to",
    "up",
    "yet",
    "with",
    "from",
    "into",
    "onto",
    "upon",
    "over",
    "under",
    "above",
    "below",
    "between",
    "among",
    "through",
    "during",
    "before",
    "after",
    "since",
    "until",
  ]);

  const capitalizeWord = (word: string, isFirst: boolean = false): string => {
    const lowerWord = word.toLowerCase();

    // If word is all uppercase, keep it as is
    if (word === word.toUpperCase() && word.length > 1) {
      return word;
    }
    // If word has internal capitalization, just ensure first letter is capitalized
    if (word.slice(1).match(/[A-Z]/)) {
      return word.charAt(0).toUpperCase() + word.slice(1);
    }
    // If it's a lowercase word and not the first word, keep it lowercase
    if (!isFirst && lowercaseWords.has(lowerWord)) {
      return lowerWord;
    }
    // Otherwise, apply title case
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  };

  return value
    .split(/[_\s]+/) // Split on both underscores and spaces
    .filter((word) => word.length > 0) // Remove empty strings
    .map((word, index) => {
      // Handle slashes within words
      if (word.includes("/")) {
        return word
          .split("/")
          .map((part, partIndex) =>
            capitalizeWord(part, index === 0 && partIndex === 0)
          )
          .join("/");
      }

      return capitalizeWord(word, index === 0);
    })
    .join(" ");
};

/**
 * Merges two sets of keywords and removes duplicates based on their prettified versions.
 * The comparison is case-insensitive and normalizes underscores/spaces.
 *
 * @param keywords1 - First array of keywords
 * @param keywords2 - Second array of keywords
 * @returns Array of unique keywords (first occurrence preserved)
 *
 * @example
 * mergeKeywords(["online_shopping", "best deals"], ["Online Shopping", "NEW_PRODUCTS"])
 * // Returns: ["online_shopping", "best deals", "NEW_PRODUCTS"]
 * // (first "online_shopping" kept, second "Online Shopping" removed as duplicate)
 */
export const mergeKeywords = (
  keywords1: string[],
  keywords2: string[]
): string[] => {
  const seen = new Set<string>();
  const merged: string[] = [];

  const addUniqueKeyword = (keyword: string) => {
    const prettified = prettifyKeyword(keyword);
    const normalizedKey =
      typeof prettified === "string" ? prettified.toLowerCase() : "";

    if (!seen.has(normalizedKey)) {
      seen.add(normalizedKey);
      merged.push(keyword);
    }
  };

  [...keywords1, ...keywords2].forEach(addUniqueKeyword);

  return merged;
};

/**
 * Standard item type used across keyword components.
 */
export interface Item {
  label?: string;
  value: string | number;
}

/**
 * Filters keywords by removing those with size 0.
 * Only applies filtering when sizes have finished loading.
 *
 * @param keywords - Array of keyword items to filter
 * @param keywordSizes - Map of keyword values to their sizes
 * @param loadingSizes - Whether keyword sizes are still loading
 * @returns Filtered keyword array (unfiltered if still loading or no sizes available)
 */
export const filterKeywordsBySize = (
  keywords: Item[] | undefined,
  keywordSizes?: Record<string, number>,
  loadingSizes?: boolean
): Item[] | undefined => {
  // Don't filter while loading - show all keywords
  if (loadingSizes) {
    return keywords;
  }

  // If no sizes available, return unfiltered
  if (!keywordSizes) {
    return keywords;
  }

  // Filter out keywords with size 0
  return keywords?.filter((item) => {
    const keywordValue = String(item.value);
    const size = keywordSizes[keywordValue];
    // Keep keywords that have no size data (undefined) or size > 0
    return size === undefined || size > 0;
  });
};
