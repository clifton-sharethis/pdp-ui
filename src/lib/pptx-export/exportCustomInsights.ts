import html2canvas from "html2canvas";
import pptx from "pptxgenjs";

import getDataFromAttributes from "./getDataFromAttributes";
import getHorizontalBarChartOptions from "./getHorizontalBarChartOptions";
import getLineChartOptions from "./getLineChartOptions";
import getVerticalBarChartOptions from "./getVerticalBarChartOptions";
import { GRAPH_TYPES } from "./types";

function getBase64FromImg(img: HTMLImageElement): string {
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get canvas context");
  ctx.drawImage(img, 0, 0);
  return canvas.toDataURL("image/png");
}

export type CustomInsightsPptxMetadata = {
  reportTitle: string;
  userName: string;
  email: string;
  orgName: string;
};

async function exportCustomInsights(
  el: HTMLElement,
  metadata: CustomInsightsPptxMetadata
) {
  const presentation = new pptx();
  const graphs = el.querySelectorAll("[data-graph-component='container']");

  const introSlide = presentation.addSlide();

  const logoImage = document.querySelector("[data-company-logo]");

  const currentLogo = "/predactiv-square-logo.webp";
  let companyLogoAspectRatio = 1;
  let logoData = currentLogo;

  if (logoImage instanceof HTMLImageElement) {
    try {
      logoData = getBase64FromImg(logoImage);
      companyLogoAspectRatio = logoImage.naturalWidth / logoImage.naturalHeight;
    } catch (error) {
      console.error("Failed to convert logo to base64:", error);
      logoData = currentLogo;
    }
  }

  const logoWidth = 1;
  const logoHeight = logoWidth / companyLogoAspectRatio;
  const logoX = 1.4;
  const logoY = 2.38 - logoHeight - 0.2;
  const logoXEnd = logoX + logoWidth;

  if (logoData) {
    try {
      introSlide.addImage({
        path: logoData,
        x: logoX,
        y: logoY,
        w: logoWidth,
        h: logoHeight,
      });
    } catch (error) {
      console.error("Failed to add logo to intro slide:", error);
    }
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

  introSlide.addText(metadata.reportTitle, {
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

    const title = graph
      .querySelector("[data-graph-title]")
      ?.getAttribute("data-graph-title");

    const description = graph
      .querySelector("[data-graph-description]")
      ?.getAttribute("data-graph-description");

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
        })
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
        })
      );
    }

    if (chartType === GRAPH_TYPES.BAR_VERTICAL) {
      slide.addChart(
        presentation.ChartType.bar,
        chartData.data,
        getVerticalBarChartOptions({
          y: lastElementYPosition,
          h: remainingHeight,
          xTitle,
        })
      );
    }

    if (chartType === GRAPH_TYPES.GEO) {
      try {
        const mapEl = content.querySelector("[data-geo-map]");
        const captureTarget =
          mapEl instanceof HTMLElement ? mapEl : content;

        const canvas = await html2canvas(captureTarget, {
          scale: 2,
          backgroundColor: "#ffffff",
          ignoreElements: (element) =>
            element.classList.contains("remove-from-png"),
        });
        const imageData = canvas.toDataURL("image/png");

        const aspectRatio = canvas.width / canvas.height;
        const mapWidth = 5.2;
        const mapHeight = Math.min(mapWidth / aspectRatio, remainingHeight);

        slide.addImage({
          data: imageData,
          x: 0.5,
          y: lastElementYPosition,
          w: mapWidth,
          h: mapHeight,
          sizing: { type: "contain", w: mapWidth, h: mapHeight },
        });

        const geoStatsRaw = chartEl.getAttribute("data-geo-stats");
        if (geoStatsRaw) {
          const geoStats: { name: string; value: string }[] =
            JSON.parse(geoStatsRaw);

          const headerColor = "#E8E5F0";
          const tableRows: pptx.TableRow[] = [
            [
              {
                text: "Location",
                options: {
                  bold: true,
                  fontSize: 9,
                  fill: { color: headerColor },
                  align: "left",
                  valign: "middle",
                },
              },
              {
                text: "Value",
                options: {
                  bold: true,
                  fontSize: 9,
                  fill: { color: headerColor },
                  align: "right",
                  valign: "middle",
                },
              },
            ],
            ...geoStats.map((row) => [
              {
                text: row.name,
                options: { fontSize: 8, align: "left" as const, valign: "middle" as const },
              },
              {
                text: row.value,
                options: { fontSize: 8, align: "right" as const, valign: "middle" as const },
              },
            ]),
          ];

          slide.addTable(tableRows, {
            x: 5.8,
            y: lastElementYPosition,
            w: 3.7,
            colW: [2.22, 1.48],
            border: { type: "solid", pt: 0.5, color: "CCCCCC" },
            rowH: 0.3,
          });
        }
      } catch (error) {
        console.error("Failed to capture geo chart:", error);
      }
    }
  }

  const outroSlide = presentation.addSlide();

  const outroLogoWidth = 0.8;
  const outroLogoHeight = outroLogoWidth / companyLogoAspectRatio;
  const outroLogoX = 5 - outroLogoWidth / 2;
  const outroLogoY = 2.61 - outroLogoHeight;

  if (logoData) {
    try {
      outroSlide.addImage({
        path: logoData,
        x: outroLogoX,
        y: outroLogoY,
        w: outroLogoWidth,
        h: outroLogoHeight,
      });
    } catch (error) {
      console.error("Failed to add logo to outro slide:", error);
    }
  }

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
  const safeName = metadata.reportTitle.replace(/[/\\?%*:|"<>]/g, "-");
  presentation.writeFile({
    fileName: safeName,
  });
}

export default exportCustomInsights;
