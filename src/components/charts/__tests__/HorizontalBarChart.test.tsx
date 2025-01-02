import React from "react";
import { render, fireEvent, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import HorizontalBarChart, { Datum } from "../HorizontalBarChart";

describe("HorizontalBarChart", () => {
  const mockData: Datum[] = [
    { name: "Category A", total: 100, overindex: 120, percentage: 0.4, key: "a" },
    { name: "Category B", total: 200, overindex: 90, percentage: 0.3, key: "b" },
    { name: "Category C", total: 150, overindex: 110, percentage: 0.3, key: "c" },
  ];

  it("renders basic chart elements", () => {
    const { container } = render(<HorizontalBarChart width={800} height={400} data={mockData} metric="total" />);

    expect(container.querySelector("svg")).toBeInTheDocument();

    const bars = container.querySelectorAll("rect");
    expect(bars.length).toBeGreaterThan(mockData.length); // Including hover rects

    mockData.forEach((item) => {
      expect(container).toHaveTextContent(item.name);
    });
  });

  it("handles empty data gracefully", () => {
    const { container } = render(<HorizontalBarChart width={800} height={400} data={[]} metric="total" />);

    expect(container).toHaveTextContent("No data");
  });

  it("formats metrics correctly for different types", () => {
    const { container } = render(<HorizontalBarChart width={800} height={400} data={mockData} metric="percentage" />);

    expect(container).toHaveTextContent("40%"); // 0.4 -> 40%
    expect(container).toHaveTextContent("30%"); // 0.3 -> 30%
  });

  it("uses custom label formatter when provided", () => {
    const customLabelFormatter = (datum: Datum, options: any) => <text {...options}>Custom-{datum.name}</text>;

    const { container } = render(
      <HorizontalBarChart
        width={800}
        height={400}
        data={mockData}
        metric="total"
        labelFormatter={customLabelFormatter}
      />,
    );

    expect(container).toHaveTextContent("Custom-Category A");
    expect(container).toHaveTextContent("Custom-Category B");
  });

  it("shows tooltip on hover", () => {
    const { container } = render(<HorizontalBarChart width={800} height={400} data={mockData} metric="total" />);

    const groups = container.querySelectorAll("[data-testid='horizontal-bar-chart-group']");
    fireEvent.mouseOver(groups[0]);

    const tooltip = document.body.querySelector('[data-testid="horizontal-bar-chart-tooltip"]');
    expect(tooltip).toBeInTheDocument();
  });

  it("applies custom background colors", () => {
    const coloredData: Datum[] = [
      { ...mockData[0], backgroundColor: "#ff0000" },
      { ...mockData[1], backgroundColor: "#00ff00" },
    ];

    const { container } = render(<HorizontalBarChart width={800} height={400} data={coloredData} metric="total" />);

    const bars = container.querySelectorAll('rect[fill="#ff0000"]');
    expect(bars.length).toBeGreaterThan(0);
  });

  it("respects shouldFormatLabels prop", () => {
    const { container, rerender } = render(
      <HorizontalBarChart width={800} height={400} data={mockData} metric="total" shouldFormatLabels={false} />,
    );

    expect(container).toHaveTextContent(mockData[0].name);

    rerender(<HorizontalBarChart width={800} height={400} data={mockData} metric="total" shouldFormatLabels={true} />);

    const formattedName = mockData[0].name.toLowerCase();
    expect(container.textContent?.toLowerCase()).toContain(formattedName);
  });
});
