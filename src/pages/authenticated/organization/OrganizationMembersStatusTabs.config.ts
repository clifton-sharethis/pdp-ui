export const ACTIVE_MEMBERS = "activeMembers" as const;
export const PENDING_INVITATION = "pendingInvitation" as const;

export const TABS = [
  { label: "Active Members", value: ACTIVE_MEMBERS },
  { label: "Pending Invitation", value: PENDING_INVITATION },
] as const;

export type TabItem = (typeof TABS)[number]["value"];
