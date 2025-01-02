import { z } from "zod";

import createTypeGuard from "../../lib/createTypeGuard";
import CommonSchema from "./Common";
import ComponentTypesSchema, {
  FreeformMultiSelectSchema,
  MultiSelectSchema,
  SelectSchema,
  TextInputSchema,
} from "./Component";

const SetAudienceAgesSchema = MultiSelectSchema.extend({
  action: z.literal("SET_AUDIENCE_AGES"),
}).merge(CommonSchema);

export const isSetAudienceAges = createTypeGuard(SetAudienceAgesSchema);

const SetAudienceCountriesSchema = MultiSelectSchema.extend({
  action: z.literal("SET_AUDIENCE_COUNTRIES"),
}).merge(CommonSchema);

export const isSetAudienceCountries = createTypeGuard(
  SetAudienceCountriesSchema
);

const SetAudienceDestinationsSchema = MultiSelectSchema.extend({
  action: z.literal("SET_AUDIENCE_DESTINATIONS"),
}).merge(CommonSchema);

export const isSetAudienceDestinations = createTypeGuard(
  SetAudienceDestinationsSchema
);

const SetAudienceGendersSchema = MultiSelectSchema.extend({
  action: z.literal("SET_AUDIENCE_GENDERS"),
}).merge(CommonSchema);

export const isSetAudienceGenders = createTypeGuard(SetAudienceGendersSchema);

const SetAudienceIncomesSchema = MultiSelectSchema.extend({
  action: z.literal("SET_AUDIENCE_INCOMES"),
}).merge(CommonSchema);

export const isSetAudienceIncomes = createTypeGuard(SetAudienceIncomesSchema);

const SetAudienceKeywordsSchema = FreeformMultiSelectSchema.extend({
  action: z.literal("SET_AUDIENCE_KEYWORDS"),
}).merge(CommonSchema);

export const isSetAudienceKeywords = createTypeGuard(SetAudienceKeywordsSchema);

const SetAudienceMappingIdsSchema = MultiSelectSchema.extend({
  action: z.literal("SET_AUDIENCE_MAPPING_IDS"),
}).merge(CommonSchema);

export const isSetAudienceMappingIds = createTypeGuard(
  SetAudienceMappingIdsSchema
);

const SetAudienceTypeSchema = SelectSchema.extend({
  action: z.literal("SET_AUDIENCE_TYPE"),
}).merge(CommonSchema);

export const isSetAudienceType = createTypeGuard(SetAudienceTypeSchema);

const SetAudienceUrlsSchema = FreeformMultiSelectSchema.extend({
  action: z.literal("SET_AUDIENCE_URLS"),
}).merge(CommonSchema);

export const isSetAudienceUrls = createTypeGuard(SetAudienceUrlsSchema);

const SetAudienceTtdPartnerIdSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_TTD_PARTNER_ID"),
}).merge(CommonSchema);

export const isSetAudienceTtdPartnerId = createTypeGuard(
  SetAudienceTtdPartnerIdSchema
);

const SetAudienceAppnexusSeatIdSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_APPNEXUS_SEAT_ID"),
  component: z.literal(ComponentTypesSchema.Values.TEXT_INPUT),
}).merge(CommonSchema);

export const isSetAudienceAppnexusSeatId = createTypeGuard(
  SetAudienceAppnexusSeatIdSchema
);

const SetAudienceYahooMdmIdSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_YAHOO_MDM_ID"),
  component: z.literal(ComponentTypesSchema.Values.TEXT_INPUT),
}).merge(CommonSchema);

export const isSetAudienceYahooMdmId = createTypeGuard(
  SetAudienceYahooMdmIdSchema
);

const SetAudienceAdelphicAdvertiserIdSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_ADELPHIC_ADVERTISER_ID"),
  component: z.literal(ComponentTypesSchema.Values.TEXT_INPUT),
}).merge(CommonSchema);

export const isSetAudienceAdelphicAdvertiserId = createTypeGuard(
  SetAudienceAdelphicAdvertiserIdSchema
);

const SetAudienceDv360IdTypeSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_DV360_ID_TYPE"),
  enum: z.enum(["Partner ID", "Advertiser ID"]),
  component: z.literal("SELECT"),
}).merge(CommonSchema);

export const isSetAudienceDv360IdType = createTypeGuard(
  SetAudienceDv360IdTypeSchema
);

const SetAudienceDv360PartnerIdSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_DV360_PARTNER_ID"),
  component: z.literal(ComponentTypesSchema.Values.TEXT_INPUT),
}).merge(CommonSchema);

export const isSetAudienceDv360PartnerId = createTypeGuard(
  SetAudienceDv360PartnerIdSchema
);

const SetAudienceDv360AdvertiserIdSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_DV360_ADVERTISER_ID"),
  component: z.literal(ComponentTypesSchema.Values.TEXT_INPUT),
}).merge(CommonSchema);

export const isSetAudienceDv360AdvertiserId = createTypeGuard(
  SetAudienceDv360AdvertiserIdSchema
);

const SetAudienceStackadaptPlatformAccountIdSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_STACKADAPT_PLATFORM_ACCOUNT_ID"),
  component: z.literal(ComponentTypesSchema.Values.TEXT_INPUT),
}).merge(CommonSchema);

export const isSetAudienceStackadaptPlatformAccountId = createTypeGuard(
  SetAudienceStackadaptPlatformAccountIdSchema
);

const SetAudienceRokuAdvertiserUidSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_ROKU_ADVERTISER_UID"),
  component: z.literal(ComponentTypesSchema.Values.TEXT_INPUT),
}).merge(CommonSchema);

export const isSetAudienceRokuAdvertiserUid = createTypeGuard(
  SetAudienceRokuAdvertiserUidSchema
);

const SetAudienceNexxenMarketIdSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_NEXXEN_MARKET_ID"),
  component: z.literal(ComponentTypesSchema.Values.TEXT_INPUT),
}).merge(CommonSchema);

export const isSetAudienceNexxenMarketId = createTypeGuard(
  SetAudienceNexxenMarketIdSchema
);

const SetAudienceAdobeAccountTokenSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_ADOBE_ACCOUNT_TOKEN"),
  component: z.literal(ComponentTypesSchema.Values.TEXT_INPUT),
}).merge(CommonSchema);

export const isSetAudienceAdobeAccountToken = createTypeGuard(
  SetAudienceAdobeAccountTokenSchema
);

const SetAudienceAdobeClientNameSchema = TextInputSchema.extend({
  action: z.literal("SET_AUDIENCE_ADOBE_CLIENT_NAME"),
  component: z.literal(ComponentTypesSchema.Values.TEXT_INPUT),
}).merge(CommonSchema);

export const isSetAudienceAdobeClientName = createTypeGuard(
  SetAudienceAdobeClientNameSchema
);

const SetHistoryItemSchema = z.discriminatedUnion("action", [
  SetAudienceAgesSchema,
  SetAudienceCountriesSchema,
  SetAudienceDestinationsSchema,
  SetAudienceGendersSchema,
  SetAudienceIncomesSchema,
  SetAudienceKeywordsSchema,
  SetAudienceMappingIdsSchema,
  SetAudienceTypeSchema,
  SetAudienceUrlsSchema,
  SetAudienceTtdPartnerIdSchema,
  SetAudienceAppnexusSeatIdSchema,
  SetAudienceYahooMdmIdSchema,
  SetAudienceAdelphicAdvertiserIdSchema,
  SetAudienceDv360IdTypeSchema,
  SetAudienceDv360PartnerIdSchema,
  SetAudienceDv360AdvertiserIdSchema,
  SetAudienceStackadaptPlatformAccountIdSchema,
  SetAudienceRokuAdvertiserUidSchema,
  SetAudienceNexxenMarketIdSchema,
  SetAudienceAdobeAccountTokenSchema,
  SetAudienceAdobeClientNameSchema,
]);

export type SetHistoryItem = z.infer<typeof SetHistoryItemSchema>;

export const isSetHistoryItem = createTypeGuard(SetHistoryItemSchema);

export default SetHistoryItemSchema;
