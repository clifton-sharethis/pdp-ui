import { DateFormat } from "../lib/valueFormatters";
import { expandObjectValues } from "./typeInferring";
import { DemographicsData } from "../models/DemographicsData";
import { CategoryData } from "../models/CategoryData";

export const TYPES = {
  MESSAGE: {
    RECEIVED: "message-received",
    SENT: "message-sent",
  },
  INPUT: {
    LIST: "inputs",
    SELECT: {
      OPTIONS: {
        DROPDOWN: "select-options-dropdown",
        CARDS: "select-options-cards",
        BUTTONS: "select-options-buttons",
      },
      FREEFORM: {
        CHIPS: "select-freeform-chips",
      },
      OPTION: "select-option",
    },
    RANGE: "range",
  },
  RESULTS: "results",
  CHART: {
    LINE: "chart-line",
    GEO_CHOROPLETH: "chart-geo-choropleth",
    DEMOGRAPHICS: "chart-audience-demographics" as const,
    INTERESTS: "chart-audience-interests" as const,
  },
} as const;

export const MESSAGE_RECEIVED = TYPES.MESSAGE.RECEIVED;
export const MESSAGE_SENT = TYPES.MESSAGE.SENT;
export const INPUTS = TYPES.INPUT.LIST;
export const SELECT_OPTIONS_BUTTONS = TYPES.INPUT.SELECT.OPTIONS.BUTTONS;
export const SELECT_OPTIONS_DROPDOWN = TYPES.INPUT.SELECT.OPTIONS.DROPDOWN;
export const SELECT_OPTIONS_CARDS = TYPES.INPUT.SELECT.OPTIONS.CARDS;
export const SELECT_FREEFORM_CHIPS = TYPES.INPUT.SELECT.FREEFORM.CHIPS;
export const SELECT_OPTION = TYPES.INPUT.SELECT.OPTION;
export const RANGE = TYPES.INPUT.RANGE;
export const RESULTS = TYPES.RESULTS;
export const CHART_LINE = TYPES.CHART.LINE;
export const CHART_GEO_CHOROPLETH = TYPES.CHART.GEO_CHOROPLETH;
export const CHART_DEMOGRAPHICS = TYPES.CHART.DEMOGRAPHICS;
export const CHART_INTERESTS = TYPES.CHART.INTERESTS;

export type MessageContent = string | string[];

export interface BaseEntry {
  id: string;
  type: string;
  failed?: boolean;
}

export type Entry = BaseEntry | Message | Inputs | Results | Chart;

export interface Message extends BaseEntry {
  type: "message-received" | "message-sent";
  content: MessageContent;
  contentHtml?: string;
  value: InputsValue;
  timestamp?: Date;
  retrying?: boolean;
  serverData?: any;
  feedback?: "positive" | "negative";
}

export interface Inputs extends BaseEntry {
  type: "inputs";
  inputs: Input[];
}

export type Input =
  | SelectOptionsButtons
  | SelectOptionsCards
  | SelectOptionsDropdown
  | SelectFreeformChips
  | Range;
export type Value = string | number;
export type InputValue = Value | Value[];
export type InputsValue = { [id: string]: InputValue };

export interface BaseInput extends BaseEntry {
  name: string;
  label?: string;
  value?: InputValue;
  promptDecorator?: string;
  promptDecoratorHtml?: string;
  needsSubmitButton: boolean;
}

const SelectsArray = expandObjectValues(TYPES.INPUT.SELECT);
export type Selects = (typeof SelectsArray)[number];

export interface BaseSelect extends BaseInput {}

export interface BaseSelectOptions extends BaseInput {
  options: SelectOption[];
}

export interface SelectOptionsButtons extends BaseSelectOptions {
  type: "select-options-buttons";
  value?: Value;
  needsSubmitButton: false;
}

export interface SelectOptionsCards extends BaseSelectOptions {
  type: "select-options-cards";
  value?: Value;
  needsSubmitButton: false;
}

export interface SelectOptionsDropdown extends BaseSelectOptions {
  type: "select-options-dropdown";
  value?: Value;
  needsSubmitButton: true;
}

export type Transformer =
  | "uppercaseWordsFirstLetter"
  | "uppercaseFirstLetter"
  | "countryIsoA2ToName"
  | "lowercase";

//TODO: have to refactor below type as it provides options as others
export interface SelectFreeformChips extends BaseSelectOptions {
  type: "select-freeform-chips";
  value?: Value[];
  chipsTransformer?: Transformer;
  needsSubmitButton: true;
  freeform?: boolean;
  allValue?: Value;
}

export interface SelectOption {
  type: "select-option";
  label: string;
  value: Value;
  promptDecorator?: string;
  selected?: boolean;
}

export interface Range extends BaseInput {
  type: "range";
  value?: Value;
  min: number;
  max: number;
  ticks: number;
  groups?: string[];
}

export interface Results extends BaseEntry {
  type: "results";
  results: BaseResultItem[];
}

export type KeyValueChartDataItem = { [prop: string]: ChartDataValue };
export type ChartDataValue = Value | Date;
export type Chart =
  | LineChart
  | GeoChoroplethChart
  | DemographicsChart
  | InterestsChart;

export interface BaseResultItem extends BaseEntry {
  label?: string;
  labelHtml?: string;
  tooltip?: string;
  downloadSupported?: boolean;
  shareSupported?: boolean;
}

export interface BaseChart extends BaseResultItem {}

export interface LineChart extends BaseChart {
  type: "chart-line";
  lines: Line[];
  xAxis: XAxis;
  data: KeyValueChartDataItem[];
}
export interface XAxis {
  dataKey: string;
  format?: DateFormat;
}

export interface Line {
  dataKey: string;
  color?: string;
}

export interface GeoChoroplethChart extends BaseChart {
  type: "chart-geo-choropleth";
  data: CountryEventsChartData;
}

export interface DemographicsChart extends BaseChart {
  type: typeof CHART_DEMOGRAPHICS;
  data: DemographicsData;
  label: string;
}

export interface InterestsChart extends BaseChart {
  type: typeof CHART_INTERESTS;
  data: CategoryData;
  label: string;
}

export interface CountryEventsChartData {
  countries: CountryData[];
  totalEvents: number;
}

export interface CountryData {
  id: string;
  name: string;
  continent: string;
  region: string;
  population: number;
  size: number;
  populationRank: number;
  indexScore: number;
  perCapitaScore: number;
  percent: number;
  days: number;
}
