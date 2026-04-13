export type DeliveryDestinationOption = { label: string; value: string };

export const DELIVERY_DESTINATION_OPTIONS: DeliveryDestinationOption[] = [
  { label: "StatSocial", value: "statsocial" },
];

export function buildContextualSimilarityNamePrefix(
  organizationName: string
): string {
  return `Predactiv > ${organizationName} > Online Media Measurement > `;
}

/**
 * Parses a stored Similar URL name into prefix + suffix only when it matches
 * the same shape as {@link buildContextualSimilarityNamePrefix} (data from DB/API).
 * Used for read-only display; does not invent a prefix from current org context.
 */
export function parseSimilarUrlPrefixedName(
  fullName: string
): { prefix: string; suffix: string } | null {
  const trimmed = fullName.trim();
  const m = trimmed.match(
    /^Predactiv > (.+) > Online Media Measurement > (.*)$/s
  );
  if (!m) return null;
  const orgSegment = m[1];
  const suffix = m[2];
  const prefix = `Predactiv > ${orgSegment} > Online Media Measurement > `;
  return { prefix, suffix };
}

export function labelForDeliveryDestination(value: string): string {
  const opt = DELIVERY_DESTINATION_OPTIONS.find((o) => o.value === value);
  return opt?.label ?? value;
}
