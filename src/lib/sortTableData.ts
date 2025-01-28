function sortTableData(sort: string | null, headers: string[]) {
  return (a: Array<string | number>, b: Array<string | number>) => {
    if (!sort) return 0;
    const [key, direction] = sort.split(",");
    const sortIndex = headers.indexOf(key);
    if (sortIndex === -1) return 0;

    const aValue = a[sortIndex];
    const bValue = b[sortIndex];

    if (typeof aValue === "string" && typeof bValue === "string") {
      return aValue.localeCompare(bValue) * (direction === "-1" ? -1 : 1);
    }

    if (typeof aValue === "number" && typeof bValue === "number") {
      return (aValue - bValue) * (direction === "-1" ? -1 : 1);
    }

    if (aValue === null || bValue !== null) {
      return aValue === null ? (direction === "-1" ? 1 : -1) : 0;
    }

    return 0;
  };
}

export default sortTableData;
