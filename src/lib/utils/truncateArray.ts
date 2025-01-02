export function truncateArray<T>(array: T[], limit: number) {
  if (array.length <= limit) {
    return { items: array, remaining: null };
  }

  return {
    items: array.slice(0, limit),
    remaining: array.length - limit,
  };
}
