import React from "react";
import { render } from "@testing-library/react";
import "@testing-library/jest-dom";
import BarChartComponent from "../BarChart";

// Mock ParentSize component since it relies on browser APIs
jest.mock("@visx/responsive", () => ({
  ParentSize: ({ children }: { children: (props: { width: number }) => React.ReactNode }) => children({ width: 800 }),
}));

describe("BarChartComponent", () => {
  const mockData = {
    category1: { value: 100 },
    category2: { value: 200 },
    category3: { value: 150 },
  };

  const mockLabelMapping = {
    category1: "First Category",
    category2: "Second Category",
    category3: "Third Category",
  };

  it("renders basic chart elements", () => {
    const { container } = render(<BarChartComponent data={mockData} />);

    // Check if SVG is rendered
    expect(container.querySelector("svg")).toBeInTheDocument();

    // Check if axes are rendered
    expect(container.querySelector(".visx-axis-bottom")).toBeInTheDocument();
    expect(container.querySelector(".visx-axis-left")).toBeInTheDocument();

    // Check if bars are rendered
    const bars = container.querySelectorAll(".visx-bar");
    expect(bars).toHaveLength(3);
  });

  it("applies label mapping correctly", () => {
    const { container } = render(<BarChartComponent data={mockData} labelMapping={mockLabelMapping} />);

    // Check if mapped labels are rendered
    expect(container).toHaveTextContent("First Category");
    expect(container).toHaveTextContent("Second Category");
    expect(container).toHaveTextContent("Third Category");
  });

  it("respects custom order when provided", () => {
    const customOrder = ["category3", "category1", "category2"];

    const { container } = render(<BarChartComponent data={mockData} order={customOrder} />);

    const bars = container.querySelectorAll(".visx-bar");
    const barHeights = Array.from(bars).map((bar) => parseFloat(bar.getAttribute("height") || "0"));

    // The heights should be in order according to the customOrder
    // category3 (150) -> category1 (100) -> category2 (200)
    expect(barHeights[0]).toBeLessThan(barHeights[2]); // 150 < 200
    expect(barHeights[1]).toBeLessThan(barHeights[2]); // 100 < 200
  });

  it("formats y-axis values correctly", () => {
    const largeNumberData = {
      category1: { value: 1000000 },
      category2: { value: 2000000 },
    };

    const { container } = render(<BarChartComponent data={largeNumberData} />);

    // Check if numbers are formatted (e.g., "1M" instead of "1000000")
    expect(container).toHaveTextContent("1M");
    expect(container).toHaveTextContent("2M");
  });

  it("handles empty data gracefully", () => {
    const { container } = render(<BarChartComponent data={{}} />);

    expect(container).toHaveTextContent("No data");
  });

  it("splits labels on small screen width", () => {
    // Reset previous mocks
    jest.resetModules();

    // Mock ParentSize to simulate small screen
    jest.mock("@visx/responsive", () => ({
      ParentSize: ({ children }: { children: (props: { width: number }) => React.ReactNode }) =>
        children({ width: 400 }),
    }));

    const dataWithLongLabels = {
      category1: { value: 100 },
    };

    const labelMappingWithLongLabels = {
      category1: "Very Long Category Name",
    };

    const { container } = render(
      <BarChartComponent data={dataWithLongLabels} labelMapping={labelMappingWithLongLabels} />,
    );

    // Check if labels are split into multiple lines
    const labelLines = container.querySelectorAll("tspan");
    expect(labelLines.length).toBeGreaterThan(1);
  });
});
