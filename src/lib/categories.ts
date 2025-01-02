import { uppercaseWordsFirstLetter } from "./valueFormatters";

const mappings = new Map<string, string>([
  ["18_24", "18 to 24"],
  ["25_34", "25 to 34"],
  ["35_44", "35 to 44"],
  ["45_54", "45 to 54"],
  ["55_64", "55 to 64"],
  ["gt65", "65+"],
  ["lt30k", "Less than $30k"],
  ["30k50k", "$30k - $50k"],
  ["50k74k", "$50k - $74k"],
  ["75k99k", "$75k - $99k"],
  ["100k150k", "$100k - $150k"],
  ["gt150k", "+$150k"],
]);

export function formatCategories(
  category: string,
  fullPath?: number | boolean
): string {
  if (typeof fullPath === "number") {
    fullPath = false;
  }

  if (fullPath === true) {
    const levels = category.split("/");

    if (levels.length === 1) {
      return formatCategories(levels[0]);
    }

    return levels.slice(1).map(formatCategories).join(" > ");
  }

  if (mappings.has(category)) {
    return mappings.get(category)!;
  }

  if (category.startsWith("/")) {
    category = category.substr(1);
  }

  const level = category.split("/").map((val) => val.trim()).length;

  category = category.split("/")[level - 1];

  if (category.endsWith("/")) {
    category = category.substr(0, category.length - 1);
  }

  category = category.replace(/_/g, " ");

  category = category.replace(/&/g, " and");

  category = category
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([0-9])/g, "$1 $2");

  category = category.charAt(0).toUpperCase() + category.slice(1);

  return uppercaseWordsFirstLetter(category);
}
