import { z } from "zod";

import createTypeGuard from "@/lib/createTypeGuard";

import { CategoryDataSchema } from "../CategoryData";
import { DatumSchema } from "../Datum";
import { DemographicsDataSchema } from "../DemographicsData";
import { GeoMapDataSchema } from "../GeoMapData";
import { LineDataSchema } from "../LineData";
import { USStatesDataSchema } from "../USStatesData";
import CommonSchema from "./Common";

const DataErrorSchema = z.object({
  data: z
    .object({
      status: z.literal("error"),
      error: z.any(),
      code: z.any(),
    })
    .or(z.string()),
  spaceOptimized: z.boolean().optional(),
});

export const isDataError = createTypeGuard(DataErrorSchema);

const GraphTypes = z.enum(["bar", "pie", "geo_map", "line", "demographics"]);

export type GraphType = z.infer<typeof GraphTypes>;

const GraphMetrics = z.enum(["percentage", "total", "overindex"]);

export type GraphMetric = z.infer<typeof GraphMetrics>;

const BarGraphSchema = z.object({
  type: z.literal(GraphTypes.Enum.bar),
  metric: GraphMetrics,
  field: z.string(),
  title: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  data: z.record(DatumSchema),
  spaceOptimized: z.boolean().optional(),
  // Not used anymore
  selectedData: z.array(z.string()).optional(),
});

export type BarGraph = z.infer<typeof BarGraphSchema>;

export const isBarGraph = createTypeGuard(BarGraphSchema);

export const isBarGraphData = createTypeGuard(BarGraphSchema.shape.data);

const PieGraphSchema = z.object({
  type: z.literal(GraphTypes.Enum.pie),
  metric: GraphMetrics,
  title: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  field: z.string(),
  selectedData: z.array(z.string()).optional(),
  data: z.record(DatumSchema),
  spaceOptimized: z.boolean().optional(),
});

export type PieGraph = z.infer<typeof PieGraphSchema>;

export const isPieGraph = createTypeGuard(PieGraphSchema);

export const isPieGraphData = createTypeGuard(PieGraphSchema.shape.data);

const WorldMapSchema = z.object({
  type: z.literal(GraphTypes.Enum.geo_map),
  metric: GraphMetrics,
  title: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  field: z.literal("geo_iso"),
  geoLevel: z.enum(["iso"]).optional(),
  data: GeoMapDataSchema,
  spaceOptimized: z.boolean().optional(),
});

export type WorldMapGraph = z.infer<typeof WorldMapSchema>;

export const isWorldMapGraph = createTypeGuard(WorldMapSchema);

export const isWorldMapGraphData = createTypeGuard(WorldMapSchema.shape.data);

const SubISOGraphSchema = z.object({
  type: z.literal(GraphTypes.Enum.geo_map),
  metric: GraphMetrics,
  title: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  field: z.literal("geo_subiso"),
  geoLevel: z.literal("subiso"),
  data: USStatesDataSchema,
  spaceOptimized: z.boolean().optional(),
});

export type SubISOGraph = z.infer<typeof SubISOGraphSchema>;

export const isSubISOGraph = createTypeGuard(SubISOGraphSchema);

export const isSubISOGraphData = createTypeGuard(SubISOGraphSchema.shape.data);

const LineGraphSchema = z.object({
  type: z.literal("line"),
  metric: GraphMetrics,
  title: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  field: z.literal("date"),
  data: LineDataSchema,
  spaceOptimized: z.boolean().optional(),
  // Not used anymore
  selectedData: z.array(z.string()).optional(),
});

export type LineGraph = z.infer<typeof LineGraphSchema>;

export const isLineGraph = createTypeGuard(LineGraphSchema);

export const isLineGraphData = createTypeGuard(LineGraphSchema.shape.data);

const CategoryBarGraphSchema = BarGraphSchema.extend({
  field: z.literal("categories"),
  data: CategoryDataSchema,
});

export type CategoryBarGraph = z.infer<typeof CategoryBarGraphSchema>;

export const isCategoryBarGraph = createTypeGuard(CategoryBarGraphSchema);

export const isCategoryBarGraphData = createTypeGuard(
  CategoryBarGraphSchema.shape.data
);

const CategoryPieGraphSchema = PieGraphSchema.extend({
  field: z.literal("categories"),
  data: CategoryDataSchema,
});

export const isCategoryPieGraph = createTypeGuard(CategoryPieGraphSchema);

export const isCategoryPieGraphData = createTypeGuard(
  CategoryPieGraphSchema.shape.data
);

const DemographicsGraphSchema = z.object({
  type: z.literal(GraphTypes.Enum.demographics),
  metric: GraphMetrics,
  title: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  field: z.literal("demographics"),
  data: DemographicsDataSchema,
  spaceOptimized: z.boolean().optional(),
});

export type DemographicsGraph = z.infer<typeof DemographicsGraphSchema>;

export const isDemographicsGraph = createTypeGuard(DemographicsGraphSchema);

export const isDemographicsGraphData = createTypeGuard(
  DemographicsGraphSchema.shape.data
);

const ShowGraphSchema = z
  .object({
    action: z.literal("SHOW_GRAPH").optional(),
    graph: z.union([
      CategoryBarGraphSchema,
      CategoryPieGraphSchema,
      BarGraphSchema,
      PieGraphSchema,
      SubISOGraphSchema,
      WorldMapSchema,
      LineGraphSchema,
      DemographicsGraphSchema,
      DataErrorSchema,
    ]),
  })
  .merge(CommonSchema);

export type ShowGraph = z.infer<typeof ShowGraphSchema>;

export const isShowGraph = createTypeGuard(ShowGraphSchema);

export const DataTypesSchema = z.union([
  BarGraphSchema.shape.data,
  CategoryBarGraphSchema.shape.data,
  LineGraphSchema.shape.data,
  WorldMapSchema.shape.data,
  SubISOGraphSchema.shape.data,
]);

export type DataTypes = z.infer<typeof DataTypesSchema>;

export default ShowGraphSchema;
