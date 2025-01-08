// eslint-disable-next-line @typescript-eslint/no-explicit-any
function downloadCSV(headers: string[], data: any[][], title?: string) {
  const csv = [headers.join(","), ...data.map((d) => d.join(","))].join("\n");

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${title || "Categories data"}.csv`;
  a.click();
  a.remove();
}

export default downloadCSV;
