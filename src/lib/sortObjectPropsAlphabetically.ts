export default function sortObjectPropsAlphabetically(
  obj: Record<string, unknown>
): Record<string, unknown> {
  const sortedKeys = Object.keys(obj).sort((a, b) => {
    if (a === "id") return -1; // 'id' comes first
    if (b === "id") return 1; // 'id' comes first
    if (a === "type") return -1; // 'type' comes second
    if (b === "type") return 1; // 'type' comes second
    return a.localeCompare(b); // Sort alphabetically for other properties
  });
  const sortedObj: Record<string, unknown> = {};

  for (const key of sortedKeys) {
    sortedObj[key] = obj[key];
  }

  return sortedObj;
}
