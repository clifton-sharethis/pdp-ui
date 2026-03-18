type GraphTypes =
  | "BAR_HORIZONTAL"
  | "BAR_VERTICAL"
  | "GEO"
  | "LINE"
  | "TABLE"
  | "WORD_CLOUD";

export const GRAPH_TYPES: Record<GraphTypes, GraphTypes> = {
  BAR_HORIZONTAL: "BAR_HORIZONTAL",
  BAR_VERTICAL: "BAR_VERTICAL",
  GEO: "GEO",
  LINE: "LINE",
  TABLE: "TABLE",
  WORD_CLOUD: "WORD_CLOUD",
};

export const NUMBER_FORMATS = {
  Total: '[>999] #0, "K"',
  Percentage: "0.0##%",
  Index: "0.0##",
};
