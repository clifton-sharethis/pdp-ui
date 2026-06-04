import { GraphMetric, GraphType } from "@/models/HistoryItem/Graph";

export const MOCKED_GRAPHS: {
  field: string;
  metric: GraphMetric;
  type: GraphType;
  id: string;
  question: string;
  title: string;
  description: string;
}[] = [
  {
    question: "What are the topics of interest for this audience?",
    field: "concepts",
    metric: "overindex",
    type: "bar",
    title: "Top Topics for this audience",
    description:
      "The top topics including keywords and concepts included in the online content consumed by this audience",
    id: "5-dashboard",
  },
  {
    question: "What are the top interest categories for this audience?",
    field: "categories",
    metric: "overindex",
    type: "bar",
    title: "Top Categories for this audience",
    description:
      "Categories this audience is more likely to be interested in than the average person",
    id: "1-dashboard",
  },
  {
    question: "What are the top channels for this audience?",
    field: "channel",
    metric: "overindex",
    type: "bar",
    title: "Top Channels for this audience",
    description: "Social channels this audience visits",
    id: "2-dashboard",
  },
  {
    question: "How does the audience's interest trend over time?",
    field: "date",
    metric: "total",
    type: "line",
    title: "Interest Over Time for this audience",
    description:
      "The change in audience interest over time, helping to identify trends in online behavior",
    id: "3-dashboard",
  },
  {
    question: "What are the top domains for this audience?",
    field: "domain",
    metric: "overindex",
    type: "bar",
    title: "Top Domains for this audience",
    description: "The top domains visited by this audience",
    id: "4-dashboard",
  },
  {
    question: "What are the ASN organizations for this audience?",
    field: "asn_org",
    metric: "overindex",
    type: "bar",
    title: "ASN Org",
    description: "ASN organizations for this audience",
    id: "12-dashboard",
  },
  {
    question: "What are the cities for this audience?",
    field: "city",
    metric: "overindex",
    type: "bar",
    title: "City",
    description: "Cities for this audience",
    id: "13-dashboard",
  },
  {
    question: "What are the postal codes for this audience?",
    field: "postal_code",
    metric: "overindex",
    type: "bar",
    title: "Postal Code",
    description: "Postal codes for this audience",
    id: "14-dashboard",
  },
  {
    question: "What are the languages for this audience?",
    field: "language",
    metric: "overindex",
    type: "bar",
    title: "Language",
    description: "Languages for this audience",
    id: "17-dashboard",
  },
  {
    question: "What are the device types for this audience?",
    field: "device_type",
    metric: "overindex",
    type: "bar",
    title: "Device Type",
    description: "Device types for this audience",
    id: "18-dashboard",
  },
  {
    question: "What are the operating systems for this audience?",
    field: "os",
    metric: "overindex",
    type: "bar",
    title: "OS",
    description: "Operating systems for this audience",
    id: "19-dashboard",
  },
  {
    question: "What is the age distribution for this audience?",
    field: "ages",
    metric: "overindex",
    type: "demographics",
    title: "Age",
    description: "Age distribution for this audience",
    id: "20-dashboard",
  },
  {
    question: "What are the dwelling types for this audience?",
    field: "dwelling_types",
    metric: "overindex",
    type: "demographics",
    title: "Dwelling Type",
    description: "Dwelling types for this audience",
    id: "21-dashboard",
  },
  {
    question: "What is the education level for this audience?",
    field: "education",
    metric: "overindex",
    type: "demographics",
    title: "Education",
    description: "Education levels for this audience",
    id: "22-dashboard",
  },
  {
    question: "What is the gender distribution for this audience?",
    field: "genders",
    metric: "overindex",
    type: "demographics",
    title: "Gender",
    description: "Gender distribution for this audience",
    id: "23-dashboard",
  },
  {
    question: "What is the home ownership status for this audience?",
    field: "home_owner",
    metric: "overindex",
    type: "demographics",
    title: "Home Owner",
    description: "Home ownership status for this audience",
    id: "24-dashboard",
  },
  {
    question: "What is the income distribution for this audience?",
    field: "incomes",
    metric: "overindex",
    type: "demographics",
    title: "Income",
    description: "Income distribution for this audience",
    id: "25-dashboard",
  },
  {
    question: "What is the household income for this audience?",
    field: "household_incomes",
    metric: "overindex",
    type: "demographics",
    title: "Household Income",
    description: "Household income for this audience",
    id: "26-dashboard",
  },
  {
    question: "What is the marital status for this audience?",
    field: "marital_statuses",
    metric: "overindex",
    type: "demographics",
    title: "Marital Status",
    description: "Marital status for this audience",
    id: "27-dashboard",
  },
  {
    question: "What is the household net worth for this audience?",
    field: "net_worths",
    metric: "overindex",
    type: "demographics",
    title: "Household Net Worth",
    description: "Household net worth for this audience",
    id: "28-dashboard",
  },
  {
    question: "What are the occupation categories for this audience?",
    field: "occupation_categories",
    metric: "overindex",
    type: "demographics",
    title: "Occupation Category",
    description: "Occupation categories for this audience",
    id: "29-dashboard",
  },
  {
    question: "What is the political party affiliation for this audience?",
    field: "political_parties",
    metric: "overindex",
    type: "demographics",
    title: "Political Party",
    description: "Political party affiliation for this audience",
    id: "30-dashboard",
  },
  {
    question: "Where are this audience's users located globally?",
    field: "geo_iso",
    metric: "total",
    type: "geo_map",
    title: "Users by Country",
    description:
      "Geographic distribution of users by country for this audience",
    id: "31-dashboard",
  },
  {
    question: "Which US states have the most users for this audience?",
    field: "geo_subiso",
    metric: "total",
    type: "geo_map",
    title: "Users by US State",
    description:
      "Geographic distribution of users across US states for this audience",
    id: "32-dashboard",
  },
];

// Charts that are currently implemented in the UI
export const IMPLEMENTED_CHARTS = new Set([
  "1-dashboard",
  "2-dashboard",
  "3-dashboard",
  "4-dashboard",
  "5-dashboard",
  "12-dashboard",
  "13-dashboard",
  "14-dashboard",
  "17-dashboard",
  "18-dashboard",
  "19-dashboard",
  "20-dashboard",
  "21-dashboard",
  "22-dashboard",
  "23-dashboard",
  "24-dashboard",
  "25-dashboard",
  "26-dashboard",
  "27-dashboard",
  "28-dashboard",
  "29-dashboard",
  "30-dashboard",
  "31-dashboard",
  "32-dashboard",
]);

// Org-level feature flag (snake_case, as stored/served by the backend) that,
// when enabled, hides the insight charts whose underlying data is pending a
// fix. See DATASPHERE-4772.
export const HIDE_PENDING_DATA_INSIGHTS_FLAG = "hide_pending_data_insights";

// Chart IDs hidden while HIDE_PENDING_DATA_INSIGHTS_FLAG is enabled, until the
// underlying data-quality issues for these fields are resolved.
export const PENDING_DATA_CHART_IDS = new Set([
  "12-dashboard", // ASN Org
  "18-dashboard", // Device Type
  "17-dashboard", // Language
  "19-dashboard", // OS
]);

// Mapping from chart ID to semantic value (uses field name)
export const CHART_VALUE_MAP: Record<string, string> = {
  "1-dashboard": "categories",
  "2-dashboard": "channel",
  "3-dashboard": "date",
  "4-dashboard": "domain",
  "5-dashboard": "concepts",
  "12-dashboard": "asn_org",
  "13-dashboard": "city",
  "14-dashboard": "postal_code",
  "17-dashboard": "language",
  "18-dashboard": "device_type",
  "19-dashboard": "os",
  "20-dashboard": "age",
  "21-dashboard": "dwelling_types",
  "22-dashboard": "education",
  "23-dashboard": "genders",
  "24-dashboard": "home_owner",
  "25-dashboard": "incomes",
  "26-dashboard": "household_incomes",
  "27-dashboard": "marital_statuses",
  "28-dashboard": "net_worths",
  "29-dashboard": "occupation_categories",
  "30-dashboard": "political_parties",
  "31-dashboard": "geo_iso",
  "32-dashboard": "geo_subiso",
};

// Mapping from audience_insights category key to the set of chart IDs in that category
export const CATEGORY_CHART_IDS: Record<string, Set<string>> = {
  onlineBehavior: new Set([
    "5-dashboard",
    "1-dashboard",
    "2-dashboard",
    "3-dashboard",
    "4-dashboard",
    "12-dashboard",
    "18-dashboard",
    "17-dashboard",
    "19-dashboard",
  ]),
  demographics: new Set([
    "20-dashboard",
    "23-dashboard",
    "25-dashboard",
    "21-dashboard",
    "22-dashboard",
    "24-dashboard",
    "26-dashboard",
    "27-dashboard",
    "28-dashboard",
    "29-dashboard",
    "30-dashboard",
  ]),
  geographics: new Set([
    "31-dashboard",
    "32-dashboard",
    "13-dashboard",
    "14-dashboard",
  ]),
};

// Reverse mapping for loading from backend
export const VALUE_TO_CHART_MAP = Object.fromEntries(
  Object.entries(CHART_VALUE_MAP).map(([k, v]) => [v, k])
) as Record<string, string>;

export const MOCKED_GRAPHS_NO_TRENDS: {
  field: string;
  metric: GraphMetric;
  type: GraphType;
  id: string;
  question: string;
  title: string;
  description: string;
}[] = [
  {
    question: "What are the topics of interest for this audience?",
    field: "concepts",
    metric: "overindex",
    type: "bar",
    title: "Top Topics for this audience",
    description:
      "The top topics including keywords and concepts included in the online content consumed by this audience",
    id: "5-dashboard",
  },
  {
    question: "What are the top interest categories for this audience?",
    field: "categories",
    metric: "overindex",
    type: "bar",
    title: "Top Categories for this audience",
    description:
      "Categories this audience is more likely to be interested in than the average person",
    id: "1-dashboard",
  },
  {
    question: "What are the top channels for this audience?",
    field: "channel",
    metric: "overindex",
    type: "bar",
    title: "Top Channels for this audience",
    description: "Social channels this audience visits",
    id: "2-dashboard",
  },
  {
    question: "What are the top domains for this audience?",
    field: "domain",
    metric: "overindex",
    type: "bar",
    title: "Top Domains for this audience",
    description: "The top domains visited by this audience",
    id: "4-dashboard",
  },
  {
    question: "What are the ASN organizations for this audience?",
    field: "asn_org",
    metric: "overindex",
    type: "bar",
    title: "ASN Org",
    description: "ASN organizations for this audience",
    id: "12-dashboard",
  },
  {
    question: "What are the cities for this audience?",
    field: "city",
    metric: "overindex",
    type: "bar",
    title: "City",
    description: "Cities for this audience",
    id: "13-dashboard",
  },
  {
    question: "What are the postal codes for this audience?",
    field: "postal_code",
    metric: "overindex",
    type: "bar",
    title: "Postal Code",
    description: "Postal codes for this audience",
    id: "14-dashboard",
  },
  {
    question: "What are the languages for this audience?",
    field: "language",
    metric: "overindex",
    type: "bar",
    title: "Language",
    description: "Languages for this audience",
    id: "17-dashboard",
  },
  {
    question: "What are the device types for this audience?",
    field: "device_type",
    metric: "overindex",
    type: "bar",
    title: "Device Type",
    description: "Device types for this audience",
    id: "18-dashboard",
  },
  {
    question: "What are the operating systems for this audience?",
    field: "os",
    metric: "overindex",
    type: "bar",
    title: "OS",
    description: "Operating systems for this audience",
    id: "19-dashboard",
  },
  {
    question: "What is the age distribution for this audience?",
    field: "ages",
    metric: "overindex",
    type: "demographics",
    title: "Age",
    description: "Age distribution for this audience",
    id: "20-dashboard",
  },
  {
    question: "What are the dwelling types for this audience?",
    field: "dwelling_types",
    metric: "overindex",
    type: "demographics",
    title: "Dwelling Type",
    description: "Dwelling types for this audience",
    id: "21-dashboard",
  },
  {
    question: "What is the education level for this audience?",
    field: "education",
    metric: "overindex",
    type: "demographics",
    title: "Education",
    description: "Education levels for this audience",
    id: "22-dashboard",
  },
  {
    question: "What is the gender distribution for this audience?",
    field: "genders",
    metric: "overindex",
    type: "demographics",
    title: "Gender",
    description: "Gender distribution for this audience",
    id: "23-dashboard",
  },
  {
    question: "What is the home ownership status for this audience?",
    field: "home_owner",
    metric: "overindex",
    type: "demographics",
    title: "Home Owner",
    description: "Home ownership status for this audience",
    id: "24-dashboard",
  },
  {
    question: "What is the income distribution for this audience?",
    field: "incomes",
    metric: "overindex",
    type: "demographics",
    title: "Income",
    description: "Income distribution for this audience",
    id: "25-dashboard",
  },
  {
    question: "What is the household income for this audience?",
    field: "household_incomes",
    metric: "overindex",
    type: "demographics",
    title: "Household Income",
    description: "Household income for this audience",
    id: "26-dashboard",
  },
  {
    question: "What is the marital status for this audience?",
    field: "marital_statuses",
    metric: "overindex",
    type: "demographics",
    title: "Marital Status",
    description: "Marital status for this audience",
    id: "27-dashboard",
  },
  {
    question: "What is the household net worth for this audience?",
    field: "net_worths",
    metric: "overindex",
    type: "demographics",
    title: "Household Net Worth",
    description: "Household net worth for this audience",
    id: "28-dashboard",
  },
  {
    question: "What are the occupation categories for this audience?",
    field: "occupation_categories",
    metric: "overindex",
    type: "demographics",
    title: "Occupation Category",
    description: "Occupation categories for this audience",
    id: "29-dashboard",
  },
  {
    question: "What is the political party affiliation for this audience?",
    field: "political_parties",
    metric: "overindex",
    type: "demographics",
    title: "Political Party",
    description: "Political party affiliation for this audience",
    id: "30-dashboard",
  },
  {
    question: "Where are this audience's users located globally?",
    field: "geo_iso",
    metric: "total",
    type: "geo_map",
    title: "Users by Country",
    description:
      "Geographic distribution of users by country for this audience",
    id: "31-dashboard",
  },
  {
    question: "Which US states have the most users for this audience?",
    field: "geo_subiso",
    metric: "total",
    type: "geo_map",
    title: "Users by US State",
    description:
      "Geographic distribution of users across US states for this audience",
    id: "32-dashboard",
  },
];
