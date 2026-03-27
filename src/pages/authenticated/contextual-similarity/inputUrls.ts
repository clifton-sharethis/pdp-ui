/**
 * Shared helpers for parsing pasted/typed URL lists (create flow and detail settings).
 */

/** True if token looks like it contains a hostname (dot + letter), to drop CSV headers etc. */
export function hasLikelyDomain(token: string): boolean {
  return /\.[a-zA-Z]/.test(token.trim());
}

/**
 * Split text on newlines, commas, semicolons, and whitespace;
 * keep only tokens that look like URLs (domain heuristic).
 */
export function parseUrlsFromInput(raw: string): string[] {
  const parts = raw
    .split(/[\n,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .filter(hasLikelyDomain);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    if (!seen.has(p)) {
      seen.add(p);
      out.push(p);
    }
  }
  return out;
}

export function mergeUniqueUrls(
  existing: string[],
  incoming: string[]
): string[] {
  const seen = new Set(existing);
  const out = [...existing];
  for (const url of incoming) {
    if (!seen.has(url)) {
      seen.add(url);
      out.push(url);
    }
  }
  return out;
}
