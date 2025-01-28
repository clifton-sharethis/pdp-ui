import { formatHumanReadableNumber } from "./valueFormatters";

const formatMetric = (value: number, metric: string) => {
  if (metric === "total") {
    return formatHumanReadableNumber(value);
  }
  if (metric === "overindex") {
    return value.toFixed(3).replace(/\.?0*$/, "");
  }

  if (metric === "percentage") {
    const percent = value * 100;
    const numberOfDecimals = percent < 1 ? 3 : 2;
    return percent.toFixed(numberOfDecimals).replace(/\.?0*$/, "") + "%";
  }

  return formatHumanReadableNumber(value);
};

export const getValueFromMetric = (value: string | number) => {
  if (typeof value === "number") return value;

  if (value.includes("%")) {
    return parseFloat(value.replace("%", "")) / 100;
  }
  if (value.endsWith("T")) {
    return parseFloat(value.replace("T", "")) * 1e12;
  }
  if (value.endsWith("B")) {
    return parseFloat(value.replace("B", "")) * 1e9;
  }
  if (value.endsWith("M")) {
    return parseFloat(value.replace("M", "")) * 1e6;
  }
  if (value.endsWith("K")) {
    return parseFloat(value.replace("K", "")) * 1e3;
  }

  return isNaN(parseFloat(value)) ? value : parseFloat(value);
};

export default formatMetric;
