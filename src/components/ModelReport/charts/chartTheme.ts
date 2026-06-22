export const chartTheme = {
  margin: { top: 16, right: 20, bottom: 44, left: 48 },
  axisStroke: "#a1a1a1",
  gridStroke: "#e1e1e1",
  tickLabel: { fill: "#666", fontSize: 11 },
  axisLabel: { fill: "#666", fontSize: 11, fontWeight: "bold" as const },
  colors: {
    primary: "#6305E0",
    secondary: "#00B8D9",
    reference: "#d93636",
    positive: "#2563eb",
    negative: "#dc2626",
    gradientStart: "#270041",
    gradientEnd: "#5F009F",
    boxLabel0: "#00B8D9",
    boxLabel1: "#ff7f0e",
  },
  areaOpacity: 0.15,
  tooltipStyle: {
    backgroundColor: "rgba(0, 0, 0, 0.9)",
    color: "white",
  },
} as const;
