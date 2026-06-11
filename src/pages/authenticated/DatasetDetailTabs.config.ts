import { SimpleTabOption } from "@/components/SimpleTabs";

export const TAB_SETTINGS = "settings";
export const TAB_COLUMNS = "columns";
export const TAB_HISTORY = "history";
export const TAB_MODEL_REPORT = "model-report";
export const TAB_PERMISSIONS = "permissions";

export const TABS: SimpleTabOption[] = [
  { label: "Settings", value: TAB_SETTINGS, disabled: false },
  { label: "Columns", value: TAB_COLUMNS, disabled: false },
  { label: "History", value: TAB_HISTORY, disabled: false },
  { label: "Model Report", value: TAB_MODEL_REPORT, disabled: false },
  // { label: "Permissions", value: TAB_PERMISSIONS },
];

export type TabItem = (typeof TABS)[number]["value"];

export const VALID_TABS: TabItem[] = TABS.map((tab) => tab.value);
