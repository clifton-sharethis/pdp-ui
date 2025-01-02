export function getInitials(name: string) {
  if (!name) {
    return "";
  }

  const [first, second] = name.split(" ");

  if (second) {
    return first[0] + second[0];
  }

  return first[0];
}
