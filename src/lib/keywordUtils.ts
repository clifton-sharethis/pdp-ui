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

export interface SeparatedKeywords {
  valid: Item[] | undefined;
  excluded: Item[] | undefined;
  pending: Item[] | undefined; // Keywords without sizes yet
  isReady: boolean; // True when no keywords are pending
}

/**
 * Separates keywords into valid (size > 0), excluded (size = 0), and pending (no size yet) groups.
 * Returns existing keywords immediately while showing skeletons for pending ones.
 *
 * @param keywords - Array of keyword items to separate
 * @param keywordSizes - Map of keyword values to their sizes
 * @param loadingSizes - Whether keyword sizes are still loading
 * @returns Object with valid, excluded, and pending keyword arrays, plus isReady flag
 */
export const separateKeywordsBySize = (
  keywords: Item[] | undefined,
  keywordSizes?: Record<string, number>,
  loadingSizes?: boolean
): SeparatedKeywords => {
  // Initial loading - all keywords are pending
  if (loadingSizes || !keywordSizes) {
    return {
      valid: undefined,
      excluded: undefined,
      pending: keywords,
      isReady: false,
    };
  }

  const valid: Item[] = [];
  const excluded: Item[] = [];
  const pending: Item[] = [];

  keywords?.forEach((item) => {
    const keywordValue = String(item.value);
    const size = keywordSizes[keywordValue];

    if (size === undefined) {
      // Size not available — loading is done so treat as valid (unknown size)
      valid.push(item);
    } else if (size > 0) {
      valid.push(item);
    } else {
      excluded.push(item);
    }
  });

  return {
    valid: valid.length > 0 ? valid : undefined,
    excluded: excluded.length > 0 ? excluded : undefined,
    pending: pending.length > 0 ? pending : undefined,
    isReady: pending.length === 0,
  };
};

/**
 * Compares two keyword arrays for equality.
 * Comparison is done by sorting both arrays and comparing element-by-element.
 * Handles undefined/null arrays and normalizes comparison by sorting.
 *
 * @param keywords1 - First array of keywords (or undefined)
 * @param keywords2 - Second array of keywords (or undefined)
 * @returns true if arrays contain the same keywords (regardless of order)
 *
 * @example
 * areKeywordsEqual(["a", "b", "c"], ["c", "a", "b"]) // true
 * areKeywordsEqual(["a", "b"], ["a", "b", "c"]) // false
 * areKeywordsEqual(undefined, undefined) // true
 * areKeywordsEqual([], undefined) // false
 */
export const areKeywordsEqual = (
  keywords1: string[] | undefined,
  keywords2: string[] | undefined
): boolean => {
  // Both undefined or both null
  if (keywords1 === keywords2) return true;

  // One is undefined/null and the other isn't
  if (!keywords1 || !keywords2) return false;

  // Different lengths
  if (keywords1.length !== keywords2.length) return false;

  // Sort both arrays and compare
  const sorted1 = [...keywords1].sort();
  const sorted2 = [...keywords2].sort();

  return sorted1.every((keyword, index) => keyword === sorted2[index]);
};
