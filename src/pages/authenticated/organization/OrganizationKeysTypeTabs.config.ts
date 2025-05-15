export const ACTIVE_KEYS = "activeKeys" as const;
export const ARCHIVED_KEYS = "archivedKeys" as const;

export const TABS = [
  { label: "Active Keys", value: ACTIVE_KEYS },
  { label: "Archived Keys", value: ARCHIVED_KEYS },
] as const;

export type TabItem = (typeof TABS)[number]["value"];
