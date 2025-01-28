export function applySeparator<T>(originalArray: T[], separator: T) {
  return originalArray.reduce((acc, curr, index) => {
    if (index < originalArray.length - 1) {
      acc.push(curr, separator);
    } else {
      acc.push(curr);
    }
    return acc;
  }, [] as T[]);
}
