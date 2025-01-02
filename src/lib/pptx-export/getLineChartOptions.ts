import pptx from "pptxgenjs";

export default function getLineChartOptions({
  y,
  h,
  isMonthly,
  yTitle,
}: {
  y: number;
  h: number;
  isMonthly: boolean;
  yTitle: string;
}): pptx.IChartOpts {
  return {
    x: 0.5,
    y,
    w: 9,
    h,

    // X axis
    catAxisBaseTimeUnit: "days",
    catAxisLabelColor: "666666",
    catAxisLabelFontFace: "Open Sans",
    catAxisLabelFontSize: 8,
    catAxisLabelPos: "low",
    catAxisMajorTimeUnit: isMonthly ? "months" : "days",
    catAxisMinorTimeUnit: "days",
    catLabelFormatCode: isMonthly ? "mmm" : "mmm dd",
    catAxisTitle: yTitle,
    showCatAxisTitle: !!yTitle,
    catAxisTitleFontFace: "Open Sans",
    catAxisTitleFontSize: 8,
    catAxisTitleColor: "666666",

    // Y axis
    valAxisLabelFormatCode: '[>999] #0, "K"', // https://www.excel-easy.com/examples/custom-number-format.html
    valAxisLabelColor: "666666",
    valAxisLabelFontFace: "Open Sans",
    valAxisLabelFontSize: 8,

    valGridLine: {
      style: "solid",
      color: "e1e1e1",
    },

    // Legend
    showLegend: false,

    // Misc
    chartColors: ["#6305E0"],
    lineDataSymbol: "circle",
    lineDataSymbolLineColor: "#6305E0",
    lineDataSymbolSize: 4,
    lineSmooth: true,
  };
}
