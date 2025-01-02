import pptx from "pptxgenjs";

import getDataFromAttributes from "@/lib/pptx-export/getDataFromAttributes";
import getHorizontalBarChartOptions from "@/lib/pptx-export/getHorizontalBarChartOptions";
import getLineChartOptions from "@/lib/pptx-export/getLineChartOptions";
import { GRAPH_TYPES } from "@/lib/pptx-export/types";
import predactivLogo from "@/public/logo.webp";
import { getImageBuffer } from "./getImageBuffer";

async function exportCustomInsights(
  el: HTMLElement,
  metadata: { conversationName: string; userName: string; email: string; orgName: string },
) {
  const presentation = new pptx();
  const graphs = el.querySelectorAll("[data-graph-component='container']");

  const introSlide = presentation.addSlide();

  const logoImage = document.querySelector("[data-company-logo]");
  let currentLogo = predactivLogo.src;

  let companyLogoAspectRatio = 16 / 9;

  if (logoImage instanceof HTMLImageElement) {
    currentLogo = logoImage?.src || predactivLogo.src;
    companyLogoAspectRatio = logoImage.naturalWidth / logoImage.naturalHeight;
  }

  const logoWidth = 1;
  const logoHeight = logoWidth / companyLogoAspectRatio;
  const logoX = 1.4;
  const logoY = 2.38 - logoHeight - 0.2;
  const logoXEnd = logoX + logoWidth;

  if (currentLogo) {
    currentLogo = await getImageBuffer(currentLogo);
    introSlide.addImage({
      data: currentLogo,
      x: logoX,
      y: logoY,
      w: logoWidth,
      h: logoHeight,
    });
  }

  introSlide.addText(metadata.orgName, {
    x: logoXEnd,
    y: logoY,
    h: logoHeight,
    w: 9 - logoXEnd,
    fontSize: 32,
    fontFace: "Calibri",
    valign: "middle",
  });

  introSlide.addText(metadata.conversationName, {
    y: 2.38,
    x: 1.26,
    h: 0.92,
    w: 9.5 - 1.26,
    fontSize: 40,
    fontFace: "Calibri",
    valign: "top",
  });

  for (let i = 0; i < graphs.length; i++) {
    const graph = graphs[i];

    const content = graph.querySelector("[data-graph-component='content']");

    if (!content || !(content instanceof HTMLElement)) {
      continue;
    }

    const chartEl = content.querySelector("[data-graph-type]");

    if (!chartEl) {
      continue;
    }

    const slide = presentation.addSlide();

    const title = graph.querySelector("[data-graph-title]")?.getAttribute("data-graph-title");

    const description = graph.querySelector("[data-graph-description]")?.getAttribute("data-graph-description");

    let lastElementYPosition = 0.5;

    if (title) {
      const numChars = title.length;
      // Max size is 180
      const numLines = Math.min(Math.round(Math.ceil(numChars) / 60), 2);
      const idealRowSizes = [0.4, 0.65];
      const height = idealRowSizes[numLines === 0 ? 0 : numLines - 1];

      slide.addText(title, {
        x: 0.5,
        y: lastElementYPosition,
        w: 9,
        h: height,
        fontSize: 16,
        bold: true,
        valign: "top",
      });

      lastElementYPosition += height;
    }

    if (description) {
      // Max size is 330
      const numChars = description.length;
      const numLines = Math.min(Math.round(Math.ceil(numChars) / 110), 3);
      const idealRowSizes = [0.4, 0.5, 0.8];
      const height = idealRowSizes[numLines === 0 ? 0 : numLines - 1];

      slide.addText(description, {
        x: 0.5,
        y: lastElementYPosition,
        w: 9,
        h: height,
        fontSize: 14,
        valign: "top",
      });

      lastElementYPosition += height;
    }

    const chartData = getDataFromAttributes(content);
    const chartType = chartEl.getAttribute("data-graph-type");
    const xTitle = chartEl.getAttribute("data-graph-x-title") || "";
    const yTitle = chartEl.getAttribute("data-graph-y-title") || "";
    const remainingHeight = 5.5 - lastElementYPosition;

    if (chartType === GRAPH_TYPES.LINE) {
      const isMonthly = chartData.data[0].values.length <= 12;

      slide.addChart(
        presentation.ChartType.line,
        chartData.data,
        getLineChartOptions({
          isMonthly,
          h: remainingHeight,
          y: lastElementYPosition,
          yTitle,
        }),
      );
    }

    if (chartType === GRAPH_TYPES.BAR_HORIZONTAL) {
      const hasLegend = chartData.groups.length > 0;

      slide.addChart(
        presentation.ChartType.bar,
        chartData.data,
        getHorizontalBarChartOptions({
          y: lastElementYPosition,
          h: remainingHeight,
          xTitle,
          hasLegend,
          colors: chartData.colors,
        }),
      );
    }
  }

  const outroSlide = presentation.addSlide();

  const outroLogoWidth = 0.8;
  const outroLogoHeight = outroLogoWidth / companyLogoAspectRatio;
  const outroLogoX = 5 - outroLogoWidth / 2;
  const outroLogoY = 2.61 - outroLogoHeight;

  outroSlide.addImage({
    data: currentLogo,
    x: outroLogoX,
    y: outroLogoY,
    w: outroLogoWidth,
    h: outroLogoHeight,
  });

  outroSlide.addText("Thank you!", {
    y: 2.61,
    x: 0,
    h: 0.4,
    w: 10,
    fontSize: 18,
    fontFace: "Calibri",
    valign: "top",
    align: "center",
  });

  outroSlide.addText(`${metadata.userName} - ${metadata.email}`, {
    y: 3,
    x: 0,
    h: 0.4,
    w: 10,
    fontSize: 14,
    fontFace: "Calibri",
    valign: "top",
    align: "center",
  });

  // TODO: Add date
  presentation.writeFile({
    fileName: `${metadata.conversationName}`,
  });
}

export default exportCustomInsights;
