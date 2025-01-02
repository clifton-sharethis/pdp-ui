import toMSDate from "./toMSDate";

type TData = Array<{
  name: string;
  labels: (string | number)[];
  values: (string | number)[];
}>;

function formatValue(value: string | null): number | string {
  if (!value) {
    return "";
  }

  return parseFloat(value);
}

function formatLabel(
  label: string | number | null,
  type: string | null
): string | number {
  if (!label) {
    return "";
  }

  if (type === "date") {
    return toMSDate(new Date(label));
  }

  return label;
}

function getDataFromAttributes(element: HTMLElement): {
  data: TData;
  groups: string[];
  colors: string[];
} {
  const data: TData = [];
  const datums = element.querySelectorAll("[data-graph-label]");
  const uniqueGroups = new Set<string>();
  const uniqueColors = new Set<string>();
  const allLabels: (string | number)[] = [];

  datums.forEach((datum) => {
    const group = datum.getAttribute("data-graph-group");
    const label = datum.getAttribute("data-graph-label");
    const color = datum.getAttribute("data-graph-color");
    const labelType = datum.getAttribute("data-graph-label-type");

    if (group) {
      uniqueGroups.add(group);
    }

    if (color) {
      uniqueColors.add(color);
    }

    if (label) {
      allLabels.push(formatLabel(label, labelType));
    }
  });

  if (uniqueGroups.size > 0) {
    uniqueGroups.forEach((group) => {
      data.push({ name: group, labels: allLabels, values: [] });
    });

    datums.forEach((datum) => {
      const group = datum.getAttribute("data-graph-group");
      const value = datum.getAttribute("data-graph-value");

      data.forEach((d) => {
        if (d.name === group) {
          d.values.push(formatValue(value));
        } else {
          d.values.push("");
        }
      });
    });
  } else {
    if (data.length === 0) {
      data.push({ name: "Values", labels: allLabels, values: [] });
    }

    datums.forEach((datum) => {
      const value = datum.getAttribute("data-graph-value");
      data[0].values.push(formatValue(value));
    });
  }

  return {
    data,
    groups: Array.from(uniqueGroups),
    colors: Array.from(uniqueColors),
  };
}

export default getDataFromAttributes;
