import { z } from "zod";

export const USStatesDataSchema = z.object({
  total_events: z.number(),
  states: z.any(),
  // states: z.record(
  //   z.string(),
  //   z.object({
  //     days: z.number(),
  //     id: z.string(),
  //     index_score: z.number(),
  //     name: z.string(),
  //     per_capita_score: z.number(),
  //     percent: z.number(),
  //     population: z.number(),
  //     size: z.number(),
  //   })
  // ),
});

export const getMetricName = (metric: "total" | "percentage" | "overindex") => {
  switch (metric) {
    case "total":
      return "size";
    case "percentage":
      return "percent";
    case "overindex":
      return "index_score";
  }
};
