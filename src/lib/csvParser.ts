/**
 * Parses a file and extracts lines from it.
 * Handles line-separated values.
 *
 * @param file - The file to parse
 * @returns Promise that resolves to an array of unique lines (strings)
 */
export async function parseLines(file: File): Promise<string[]> {
  const text = await file.text();

  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  // Remove duplicates while preserving order
  return Array.from(new Set(lines));
}
