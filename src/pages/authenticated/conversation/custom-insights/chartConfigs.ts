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
    question: "What are the demographics for this audience?",
    field: "demographics",
    metric: "percentage",
    type: "demographics",
    title: "Demographics for this audience",
    description:
      "Demographic breakdown of this audience including age, gender, income, and more",
    id: "6-dashboard",
  },
];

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
    question: "What are the demographics for this audience?",
    field: "demographics",
    metric: "percentage",
    type: "demographics",
    title: "Demographics for this audience",
    description:
      "Demographic breakdown of this audience including age, gender, income, and more",
    id: "6-dashboard",
  },
];
