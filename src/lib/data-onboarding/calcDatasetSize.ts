import { Dataset } from "@/models/Dataset";

export function calcDatasetSize(dataset: Pick<Dataset, "history">) {
  return dataset.history
    .filter((item) => item.size)
    .reduce((acc, item) => {
      const value = calcDatasetHistoryItemSize(item);
      return acc + value;
    }, 0);
}

export function calcDatasetHistoryItemSize(
  historyItem: Pick<Dataset["history"][number], "size">
) {
  let value = historyItem.size!;
  if (typeof value === "string") {
    value = parseInt((historyItem.size as string).replace(" Bytes", "").trim());
  }
  return value;
}
