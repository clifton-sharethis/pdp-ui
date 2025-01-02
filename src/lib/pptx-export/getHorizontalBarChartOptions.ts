import { NUMBER_FORMATS } from "./types";
import pptx from "pptxgenjs";

export default function getHorizontalBarChartOptions({
  y,
  h,
  xTitle,
  hasLegend,
  colors,
}: {
  y: number;
  h: number;
  xTitle: string;
  hasLegend: boolean;
  colors: string[];
}): pptx.IChartOpts {
  return {
    x: 0.5,
    y,
    w: 9,
    h,

    barDir: "bar",
    barOverlapPct: 100,
    barGapWidthPct: 50,

    catAxisLineColor: "666666",
    catAxisLabelFontSize: 8,
    catAxisLabelColor: "666666",
    catAxisLabelFontFace: "Open Sans",

    valAxisLineColor: "666666",
    valAxisLabelFontSize: 8,
    valAxisLabelColor: "666666",
    valAxisLabelFontFace: "Open Sans",
    valAxisTitle: xTitle,
    showValAxisTitle: !!xTitle,
    valAxisTitleFontFace: "Open Sans",
    valAxisTitleFontSize: 8,
    valAxisTitleColor: "666666",
    valAxisMinVal: 0,
    valAxisLabelFormatCode: !!xTitle
      ? NUMBER_FORMATS[xTitle as keyof typeof NUMBER_FORMATS]
      : "",

    showValue: true,
    dataLabelPosition: "r",
    dataLabelFormatCode: !!xTitle
      ? NUMBER_FORMATS[xTitle as keyof typeof NUMBER_FORMATS]
      : "",
    dataLabelColor: "717171",
    dataLabelFontSize: 7,

    valGridLine: {
      style: "solid",
      color: "e1e1e1",
    },

    showLegend: hasLegend,
    legendPos: "t",

    chartColors: hasLegend ? colors : ["6305E0"],

    title: "",
    showTitle: false,
  };
}
