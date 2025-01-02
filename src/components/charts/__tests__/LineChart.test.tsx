import React, { act } from "react";
import { render, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import LineChart from "../LineChart";
import dayjs from "dayjs";

// Mock window.setTimeout since we use it for tooltip handling
jest.useFakeTimers();

describe("LineChart", () => {
  const mockData = [
    { date: dayjs("2024-01-01").toDate(), events: 100 },
    { date: dayjs("2024-01-02").toDate(), events: 150 },
    { date: dayjs("2024-01-03").toDate(), events: 200 },
  ];

  const defaultProps = {
    data: mockData,
    lines: [{ dataKey: "events" }],
    xAxis: { dataKey: "date", format: "MMM DD, YYYY", interval: "daily" },
    width: 800,
    height: 400,
  };

  it("renders basic chart elements", () => {
    const { container } = render(<LineChart {...defaultProps} />);

    // Check if SVG is rendered
    expect(container.querySelector("svg")).toBeInTheDocument();

    // Check if axes are rendered
    expect(container.querySelector(".visx-axis-bottom")).toBeInTheDocument();
    expect(container.querySelector(".visx-axis-left")).toBeInTheDocument();

    // Check if line path is rendered
    expect(container.querySelector("path")).toBeInTheDocument();

    // Check if data points are rendered
    const circles = container.querySelectorAll("circle");
    expect(circles).toHaveLength(mockData.length);
  });

  it("shows tooltip on hover", async () => {
    const { container } = render(<LineChart {...defaultProps} />);

    // Find and hover over a data point's hover area
    const hoverAreas = container.querySelectorAll("rect");
    await act(async () => {
      fireEvent.mouseMove(hoverAreas[1]); // Hover over second data point
    });

    // Check if tooltip is shown
    expect(container.querySelector(".visx-tooltip")).toBeInTheDocument();

    // Check tooltip content
    expect(container.querySelector(".visx-tooltip")).toHaveTextContent("Jan 02, 2024: 150");

    // Check if hover guide line is shown
    expect(container.querySelector(".bg-neutral-300")).toBeInTheDocument();
  });

  it("hides tooltip on mouse leave", async () => {
    const { container } = render(<LineChart {...defaultProps} />);

    // Show tooltip
    const hoverAreas = container.querySelectorAll("rect");
    await act(async () => {
      fireEvent.mouseMove(hoverAreas[1]);
    });

    // Hide tooltip
    await act(async () => {
      fireEvent.mouseLeave(hoverAreas[1]);
      jest.runAllTimers();
    });

    // Check if tooltip is hidden
    expect(container.querySelector(".visx-tooltip")).not.toBeInTheDocument();
  });

  it("handles multiple lines", () => {
    const multiLineData = [
      { date: "2024-01-01", line1: 100, line2: 150 },
      { date: "2024-01-02", line1: 150, line2: 200 },
    ];

    const multiLineProps = {
      ...defaultProps,
      data: multiLineData,
      lines: [
        { dataKey: "line1", color: "#ff0000" },
        { dataKey: "line2", color: "#00ff00" },
      ],
    };

    const { container } = render(<LineChart {...multiLineProps} />);

    // Check if both lines are rendered
    const paths = container.querySelectorAll("path");
    expect(paths.length).toBe(2);

    // Check if colors are applied correctly
    expect(paths[0]).toHaveAttribute("stroke", "#ff0000");
    expect(paths[1]).toHaveAttribute("stroke", "#00ff00");
  });

  it("handles different time intervals", () => {
    const monthlyData = [
      { date: "2024-01-01", events: 100 },
      { date: "2024-02-01", events: 150 },
      { date: "2024-03-01", events: 200 },
    ];

    const monthlyProps = {
      ...defaultProps,
      data: monthlyData,
      xAxis: { dataKey: "date", format: "date", interval: "monthly" },
    };

    const { container } = render(<LineChart {...monthlyProps} />);

    // Check if monthly ticks are rendered
    const ticks = container.querySelectorAll(".visx-axis-bottom .visx-axis-tick");
    expect(ticks).toHaveLength(3);
  });

  it("applies correct data attributes for graph export", () => {
    const { container } = render(<LineChart {...defaultProps} />);

    const chartContainer = container.querySelector('[data-graph-type="LINE"]');

    expect(chartContainer).toBeInTheDocument();
    expect(chartContainer).toHaveAttribute("data-graph-y-title", "Count");

    // Check if data points have correct attributes
    const dataPoints = container.querySelectorAll("[data-graph-value]");
    expect(dataPoints).toHaveLength(mockData.length);
    expect(dataPoints[0]).toHaveAttribute("data-graph-value", "100");
    expect(dataPoints[0]).toHaveAttribute("data-graph-label-type", "date");
  });

  it("handles empty data gracefully", () => {
    const emptyProps = {
      ...defaultProps,
      data: [],
    };

    const { container } = render(<LineChart {...emptyProps} />);

    // Check if "No data" text is rendered
    expect(container).toHaveTextContent("No data");
  });
});
