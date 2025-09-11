type CSVConfig<T> = {
<<<<<<< HEAD
  key: string;
  label: string;
  render?: (row: T) => string | string[] | undefined;
  explode?: boolean;
};

export function exportToCSV<T>(
  rows: T[],
  config: CSVConfig<T>[],
  filename = "export.csv"
) {
  if (!rows.length) return;

  const headers = config.map((c) => escapeCSV(c.label));

  // Helper to normalize value to array
  const getColumnValues = (row: T, col: CSVConfig<T>): string[] => {
    let value: string | string[] | undefined;

    if (col.render) {
      value = col.render(row);
    } else {
      const raw = getNestedValue(row, col.key);
      value = raw !== undefined ? String(raw) : "";
    }

    if (value === undefined) value = "";
    return Array.isArray(value) ? value.map(String) : [String(value)];
  };

  const data: string[][] = [];

  for (const row of rows) {
    // Map columns with their values
    const columnValues = config.map((col) => ({
      key: col.key,
      values: getColumnValues(row, col),
      explode: !!col.explode,
    }));

    // Group columns by tiedTo key to explode together
    const groups: { [key: string]: typeof columnValues } = {};

    for (const col of columnValues) {
      if (col.explode) {
        groups[col.key] = [col]; // standalone explode
      } 
    }

    // Determine max rows needed for this row
    const maxRows = Math.max(
      1,
      ...Object.values(groups).map((grp) => Math.max(...grp.map((c) => c.values.length)))
    );

    // Generate exploded rows
    for (let i = 0; i < maxRows; i++) {
      const newRow: string[] = [];

      for (const col of columnValues) {
        if (col.explode) {
          newRow.push(col.values[i] ?? "");
        } else {
          // non-exploding column: repeat first value
          newRow.push(col.values[0] ?? "");
        }
      }

      data.push(newRow);
    }
  }

  const csvContent = [headers, ...data].map((row) => row.join(",")).join("\n");

  triggerDownload(csvContent, filename);
}

// helpers

function getNestedValue(obj: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce((acc, key) => (acc as Record<string, unknown>)?.[key], obj);
}

function escapeCSV(value: unknown): string {
  let str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    str = '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function triggerDownload(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
=======
    key: string;
    label: string;
    render?: (row: T) => string | undefined;
  };
  
  export function exportToCSV<T>(
    rows: T[],
    config: CSVConfig<T>[],
    filename = "export.csv"
  ) {
    if (!rows.length) return;
  
    // headers
    const headers = config.map((c) => escapeCSV(c.label));
  
    // data
    const data = rows.map((row) =>
      config.map((c) => {
        if (c.render) {
          return escapeCSV(c.render(row));
        }
        const value = getNestedValue(row, c.key);
        return escapeCSV(value ?? "");
      })
    );
  
    const csvContent = [headers, ...data].map((row) => row.join(",")).join("\n");
  
    triggerDownload(csvContent, filename);
  }
  
  // helpers
  
  function getNestedValue(obj: unknown, path: string): unknown {
    return path.split(".").reduce((acc, key) => (acc as Record<string, unknown>)?.[key], obj);
  }
  
  function escapeCSV(value: unknown): string {
    let str = String(value ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      str = '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }
  
  function triggerDownload(content: string, filename: string) {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
  
>>>>>>> b60c920 (added download as csv functionality)
