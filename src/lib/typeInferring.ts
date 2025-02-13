import { TYPES, Entry, Input, Chart } from "./legacyTypes";

export function isMessageEntry({ type }: Entry) {
  return expandObjectValues(TYPES.MESSAGE).includes(type);
}

export function isInputEntry({ type }: Entry) {
  return expandObjectValues(TYPES.INPUT).includes(type);
}

export function isSelectInput({ type }: Input) {
  expandObjectValues(TYPES.INPUT.SELECT).includes(type);
}

export function isSelectOptionsInput({ type }: Input) {
  return expandObjectValues(TYPES.INPUT.SELECT.OPTIONS).includes(type);
}

export function isSelectButtonsInput({ type }: Input) {
  return TYPES.INPUT.SELECT.OPTIONS.BUTTONS === type;
}

export function isSelectCardsInput({ type }: Input) {
  return TYPES.INPUT.SELECT.OPTIONS.CARDS === type;
}

export function isSelectDropdownInput({ type }: Input) {
  return TYPES.INPUT.SELECT.OPTIONS.DROPDOWN === type;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function isSelectInputOption({ type }: any) {
  return TYPES.INPUT.SELECT.OPTION === type;
}

export function isSelectFreeformInput({ type }: Input) {
  return expandObjectValues(TYPES.INPUT.SELECT.FREEFORM).includes(type);
}

export function isSelectFreeformChips({ type }: Input) {
  return TYPES.INPUT.SELECT.FREEFORM.CHIPS === type;
}

export function isRangeInput({ type }: Input) {
  return TYPES.INPUT.RANGE === type;
}

export function isResultsEntry({ type }: Entry) {
  return TYPES.RESULTS === type;
}

export function isChartEntry({ type }: Entry) {
  return expandObjectValues(TYPES.CHART).includes(type);
}

export function isLineChart({ type }: Chart) {
  return expandObjectValues(TYPES.CHART.LINE).includes(type);
}

export function isGeoCloroplethChart({ type }: Chart) {
  return expandObjectValues(TYPES.CHART.GEO_CHOROPLETH).includes(type);
}

export function isDemographicsChart({ type }: Chart) {
  return expandObjectValues(TYPES.CHART.DEMOGRAPHICS).includes(type);
}

export function isInterestsChart({ type }: Chart) {
  return expandObjectValues(TYPES.CHART.INTERESTS).includes(type);
}

export function expandObjectValues(o: object | string): string[] {
  return typeof o === "object"
    ? Object.values(o)
        .map((v) => (typeof v === "object" ? expandObjectValues(v) : v))
        .flat()
    : [o];
}
