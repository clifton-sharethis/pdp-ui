export const TAB_SETTINGS = "settings";
export const TAB_COLUMNS = "columns";
export const TAB_HISTORY = "history";
export const TAB_PERMISSIONS = "permissions";

export const TABS = [
  { label: "Settings", value: TAB_SETTINGS, notAccessible: false },
  { label: "Columns", value: TAB_COLUMNS, notAccessible: false },
  { label: "History", value: TAB_HISTORY, notAccessible: false },
  // { label: "Permissions", value: TAB_PERMISSIONS },
];

export type TabItem = (typeof TABS)[number]["value"];
