export function snakeCaseToCamelCase(str: string) {
  if (isSnakeUpperCase(str)) {
    return str;
  }
  return str.replace(/(_\w)/g, (match) => match[1].toUpperCase());
}

function isSnakeUpperCase(str: string) {
  return /^[A-Z0-9_]+$/.test(str);
}

function isCamelCase(str: string) {
  return /^([a-z]+)(([A-Z]([a-z]+))+)$/.test(str);
}

export function camelCaseToSnakeCase(str: string) {
  if (!isCamelCase(str)) {
    return str;
  }
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function camelCaseToWords(str: string) {
  return str
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2");
}
