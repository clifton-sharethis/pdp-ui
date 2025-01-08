import { z } from "zod";

import createTypeGuard from "../../lib/createTypeGuard";
import CommonSchema from "./Common";
import { SelectSchema } from "./Component";

const GetInsightsSchema = SelectSchema.extend({
  action: z.literal("GET_INSIGHTS"),
}).merge(CommonSchema);

export const isGetInsights = createTypeGuard(GetInsightsSchema);

const ShowAudienceDemographicsSchema = SelectSchema.extend({
  action: z.literal("SHOW_AUDIENCE_DEMOGRAPHICS"),
  graph: z.object({
    type: z.literal("audience_demographics"),
    data: z.any(),
  }),
}).merge(CommonSchema);

export const isShowAudienceDemographics = createTypeGuard(
  ShowAudienceDemographicsSchema
);

const ShowAudienceInterestsSchema = SelectSchema.extend({
  action: z.literal("SHOW_AUDIENCE_INTERESTS"),
  graph: z.object({
    type: z.literal("audience_interests"),
    data: z.any(),
  }),
}).merge(CommonSchema);

export const isShowAudienceInterests = createTypeGuard(
  ShowAudienceInterestsSchema
);

const ShowGeographyAndCountrySchema = SelectSchema.extend({
  action: z.literal("SHOW_GEOGRAPHY_AND_COUNTRY"),
  graph: z.object({
    type: z.literal("geography_and_country"),
    data: z.any(),
  }),
}).merge(CommonSchema);

export const isShowGeographyAndCountry = createTypeGuard(
  ShowGeographyAndCountrySchema
);

const ShowInterestOverTimeSchema = SelectSchema.extend({
  action: z.literal("SHOW_INTEREST_OVER_TIME"),
  graph: z.object({
    type: z.literal("interest_over_time"),
    data: z.any(),
  }),
}).merge(CommonSchema);

export const isShowInterestOverTime = createTypeGuard(
  ShowInterestOverTimeSchema
);
