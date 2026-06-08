export type AudienceInsightsFlags = {
  onlineBehavior: boolean;
  demographics: boolean;
  geographics: boolean;
};

export const INSIGHTS_CHART_LABELS: Record<string, string> = {
  "20-dashboard": "Age",
  "12-dashboard": "ASN Org",
  "1-dashboard": "Top Categories",
  "2-dashboard": "Top Channel",
  "13-dashboard": "City",
  "5-dashboard": "Top Topics",
  "31-dashboard": "Country",
  "3-dashboard": "Interest Over Time",
  "18-dashboard": "Device Type",
  "4-dashboard": "Top Domain",
  "21-dashboard": "Dwelling Type",
  "22-dashboard": "Education",
  "23-dashboard": "Gender",
  "24-dashboard": "Home Ownership",
  "26-dashboard": "Household Income",
  "28-dashboard": "Net Worth",
  "25-dashboard": "Income",
  "17-dashboard": "Language",
  "27-dashboard": "Marital Status",
  "29-dashboard": "Occupation",
  "19-dashboard": "OS",
  "30-dashboard": "Political Party",
  "14-dashboard": "Postal Code",
  "32-dashboard": "State",
  "33-dashboard": "Amex Card Ownership",
  "34-dashboard": "Cat Ownership",
  "35-dashboard": "Household with Children",
  "36-dashboard": "Credit Card Ownership",
  "37-dashboard": "Dog Ownership",
  "38-dashboard": "Investment Ownership",
  "39-dashboard": "Pet Ownership",
  "40-dashboard": "Premium Amex Card Ownership",
  "41-dashboard": "Premium Credit Card Ownership",
  "42-dashboard": "Stocks & Bonds Ownership",
};

export const INSIGHTS_CATEGORY_FLAG_MAP: Record<string, keyof AudienceInsightsFlags> =
  {
    "Online Behavior": "onlineBehavior",
    Demographics: "demographics",
    Geographics: "geographics",
  };

export const INSIGHTS_CHART_CATEGORIES: { name: string; chartIds: string[] }[] =
  [
    {
      name: "Online Behavior",
      chartIds: [
        "5-dashboard",
        "1-dashboard",
        "2-dashboard",
        "3-dashboard",
        "4-dashboard",
        "12-dashboard",
        "18-dashboard",
        "17-dashboard",
        "19-dashboard",
      ],
    },
    {
      name: "Demographics",
      chartIds: [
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
        "33-dashboard",
        "34-dashboard",
        "35-dashboard",
        "36-dashboard",
        "37-dashboard",
        "38-dashboard",
        "39-dashboard",
        "40-dashboard",
        "41-dashboard",
        "42-dashboard",
      ],
    },
    {
      name: "Geographics",
      chartIds: [
        "31-dashboard",
        "32-dashboard",
        "13-dashboard",
        "14-dashboard",
      ],
    },
  ];
