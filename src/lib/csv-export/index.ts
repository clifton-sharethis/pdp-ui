type CSVConfig<T> = {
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
  