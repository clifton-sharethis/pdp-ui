export type Filter = {
  category: {
    label: string;
    key: string;
  };
  values: Array<string | { label: string; name: string }>;
};

const filters: Filter[] = [
  {
    category: {
      label: "Regions",
      key: "regions",
    },
    values: [], //TODO: Async fetch
  },
  {
    category: {
      label: "Page Content-Language",
      key: "languages",
    },
    values: [], //TODO: Async fetch
  },
  {
    category: {
      label: "Age",
      key: "ages",
    },
    values: [
      { label: "18 - 24", name: "18_24" },
      { label: "25 - 34", name: "25_34" },
      { label: "35 - 44", name: "35_44" },
      { label: "45 - 54", name: "45_54" },
      { label: "55 - 64", name: "55_64" },
      { label: "> 65", name: "gt_65" },
      { label: "Unknown", name: "unknown" },
    ],
  },
  {
    category: {
      label: "Gender",
      key: "genders",
    },
    values: [
      { label: "Male", name: "male" },
      { label: "Female", name: "female" },
      { label: "Unknown", name: "unknown" },
    ],
  },
  {
    category: {
      label: "Income",
      key: "incomes",
    },
    values: [
      { label: "< 30K", name: "lt_30k" },
      { label: "30K - 50K", name: "30k_50k" },
      { label: "50K - 74K", name: "50k_74k" },
      { label: "75K - 99K", name: "75k_99k" },
      { label: "100K - 150K", name: "100k_150k" },
      { label: "> 150K", name: "gt_150k" },
      { label: "Unknown", name: "unknown" },
    ],
  },
  {
    category: {
      label: "Dwelling Type",
      key: "liDwellingType",
    },
    values: ["Single Family", "Multi Family Dwelling/Apartment"],
  },
  {
    category: {
      label: "Education",
      key: "liEducation",
    },
    values: [
      "Doctorate/PhD or Above",
      "Completed Graduate School",
      "Completed College",
      "Some College",
      "Attended Vocational/Technical",
      "Completed High School",
      "Some High School",
    ],
  },
  {
    category: {
      label: "Home Owner",
      key: "liHomeOwner",
    },
    values: ["Home Owner", "Probable Home Owner", "Renter"],
  },
  {
    category: {
      label: "Marital Status",
      key: "liMaritalStatus",
    },
    values: ["Married", "Single"],
  },
  {
    category: {
      label: "Net Worth",
      key: "liNetWorthHh",
    },
    values: [
      "Greater than $499,999",
      "$250,000 - $499,999",
      "$100,000 - $249,999",
      "$50,000 - $99,999",
      "$25,000 - $49,999",
      "$10,000 - $24,999",
      "$5,000 - $9,999",
      "$1 - $4,999",
      "Less than $1",
    ],
  },
  {
    category: {
      label: "Occupation Category",
      key: "liOccupationCategory",
    },
    values: [
      "Professional",
      "White Collar Worker",
      "Blue Collar",
      "Homemaker",
      "Upper Management",
      "Lower Management",
      "Retired",
      "Other",
    ],
  },
  // {
  //   category: {
  //     label: "Income",
  //     key: "liIncomeHh",
  //   },
  //   values: [
  //     "$250K +",
  //     "$200,000-$249,999",
  //     "$175,000-$199,999",
  //     "$150,000-$174,999",
  //     "$100,000-$149,999",
  //     "$75,000-$99,999",
  //     "$60,000-$74,999",
  //     "$50,000-$59,999",
  //     "$40,000-$49,999",
  //     "$30,000-$39,999",
  //     "$20,000-$29,999",
  //     "$10,000-$19,999",
  //     "Under $10,000",
  //   ],
  // },
  {
    category: {
      label: "Political Party",
      key: "liPoliticalParty",
    },
    values: [
      "Republican",
      "Democrat",
      "Independent",
      "Independence",
      "Conservative",
      "Libertarian",
      "Liberal",
    ],
  },
  {
    category: {
      label: "Retail Preference",
      key: "retailerPreference",
    },
    values: [
      "Albertsons - High",
      "Albertsons - Medium",
      "Albertsons - Low",
      "Amazon - High",
      "Amazon - Medium",
      "Amazon - Low",
      "Bj's Wholesale Club - High",
      "Bj's Wholesale Club - Medium",
      "Bj's Wholesale Club - Low",
      "Costco - High",
      "Costco - Medium",
      "Costco - Low",
      "Cvs Pharmacy - High",
      "Cvs Pharmacy - Medium",
      "Cvs Pharmacy - Low",
      "Food Lion - High",
      "Food Lion - Medium",
      "Food Lion - Low",
      "Giant Food Inc. - High",
      "Giant Food Inc. - Medium",
      "Giant Food Inc. - Low",
      "Hannaford Brothers Company - High",
      "Hannaford Brothers Company - Medium",
      "Hannaford Brothers Company - Low",
      "Home Depot - High",
      "Home Depot - Medium",
      "Home Depot - Low",
      "Kroger - High",
      "Kroger - Medium",
      "Kroger - Low",
      "Lowe's - High",
      "Lowe's - Medium",
      "Lowe's - Low",
      "Publix - High",
      "Publix - Medium",
      "Publix - Low",
      "Sam's Club - High",
      "Sam's Club - Medium",
      "Sam's Club - Low",
      "Stop & Shop - High",
      "Stop & Shop - Medium",
      "Stop & Shop - Low",
      "Target - High",
      "Target - Medium",
      "Target - Low",
      "Walgreens - High",
      "Walgreens - Medium",
      "Walgreens - Low",
      "Walmart - High",
      "Walmart - Medium",
      "Walmart - Low",
    ],
  },
];

export default filters;
