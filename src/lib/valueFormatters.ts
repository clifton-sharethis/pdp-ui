import dayjs from "dayjs";
import isoA2map from "@/public/geo/ISO3166-1.alpha2.json";

import { Value } from "@/contexts/chatbot-conversation/contract/types";

export type DateFormat = "month-day" | string;

export function formatValue(
  value?: Value | Value[] | Date,
  format?: DateFormat
) {
  return [value]
    .flat()
    .filter((f) => f)
    .map((value) => {
      if (value instanceof Date) {
        if (format) {
          if (format === "month-day") {
            return dayjs(value as Date).format("MMM DD");
          }
          return dayjs(value as Date).format(format);
        } else {
          return dayjs(value as Date).format("YYYY-MM-DD");
        }
      } else if (typeof value === "number") {
        return formatHumanReadableNumber(value as number);
      }
      return value?.toString() || "";
    })
    .join(", ");
}

export function formatHumanReadableNumber(num: number) {
  if (num >= 1e12) {
    return precisionFloor(num / 1e12) + "T";
  }
  if (num >= 1e9) {
    return precisionFloor(num / 1e9) + "B";
  }
  if (num >= 1e6) {
    return precisionFloor(num / 1e6) + "M";
  } else if (num >= 1e3) {
    return precisionFloor(num / 1e3) + "K";
  } else {
    return precisionFloor(num).toString();
  }
}

export function precisionFloor(num: number, precision: number = 2) {
  return Math.floor(num * 10 ** precision) / 10 ** precision;
}

export function uppercaseWordsFirstLetter(text: string) {
  return text.replace(/\b\w/g, (match) => match.toUpperCase());
}

export function uppercaseFirstLetter(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function countryIsoA2ToName(isoA2: string) {
  return (isoA2map as Record<string, string>)[isoA2] || isoA2;
}
