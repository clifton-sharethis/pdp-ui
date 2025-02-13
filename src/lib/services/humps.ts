import {
  camelize as humpsCamelize,
  decamelize as humpsDecamelize,
  HumpsProcessor,
} from "humps";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type JsonObject = { [key: string]: any };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type JsonArray = any[];

const exceptions: string[] = ["apa_token"];

const shouldTransform: HumpsProcessor = (
  key: string,
  convert: (key: string) => string
): string => {
  if (key.startsWith("_")) {
    return key;
  }

  if (key === key.toUpperCase()) {
    return key;
  }

  if (exceptions.includes(key)) {
    return key;
  }

  return convert(key);
};

function customCamelizeKeys(
  obj: JsonObject | JsonArray
): JsonObject | JsonArray {
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    const result: JsonObject = {};
    for (const key in obj) {
      // eslint-disable-next-line no-prototype-builtins
      if (obj.hasOwnProperty(key)) {
        if (key === "data" || key === "audience") {
          result[key] = obj[key]; // Do not transform the 'data' key
        } else {
          const transformedKey = shouldTransform(key, humpsCamelize);
          result[transformedKey] = customCamelizeKeys(obj[key]);
        }
      }
    }
    return result;
  } else if (Array.isArray(obj)) {
    return obj.map((item) => customCamelizeKeys(item));
  }
  return obj;
}

function customDecamelizeKeys(
  obj: JsonObject | JsonArray
): JsonObject | JsonArray {
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    const result: JsonObject = {};
    for (const key in obj) {
      // eslint-disable-next-line no-prototype-builtins
      if (obj.hasOwnProperty(key)) {
        if (key === "data") {
          result[key] = obj[key]; // Do not transform the 'data' key
        } else {
          const transformedKey = shouldTransform(key, humpsDecamelize);
          result[transformedKey] = customDecamelizeKeys(obj[key]);
        }
      }
    }
    return result;
  } else if (Array.isArray(obj)) {
    return obj.map((item) => customDecamelizeKeys(item));
  }
  return obj;
}

export { customCamelizeKeys, customDecamelizeKeys };
