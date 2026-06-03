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
  obj: JsonObject | JsonArray,
  skipPaths: string[] = [],
  currentPath = ""
): JsonObject | JsonArray {
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    const result: JsonObject = {};
    for (const key in obj) {
      // eslint-disable-next-line no-prototype-builtins
      if (obj.hasOwnProperty(key)) {
        const newPath = currentPath ? `${currentPath}.${key}` : key;
        
        if (key === "data" || key === "audience" || skipPaths.includes(newPath)) {
          result[key] = obj[key]; // Do not transform keys in skip paths
        } else if (key === "model_reports_generated") {
          // This is a dictionary keyed by data values (taxonomy/seed slugs that
          // may contain underscores). Camelize the field name itself but leave
          // its child keys verbatim so they keep matching seed_id values.
          const transformedKey = shouldTransform(key, humpsCamelize);
          result[transformedKey] = obj[key];
        } else {
          const transformedKey = shouldTransform(key, humpsCamelize);
          result[transformedKey] = customCamelizeKeys(obj[key], skipPaths, newPath);
        }
      }
    }
    return result;
  } else if (Array.isArray(obj)) {
    return obj.map((item, index) => 
      customCamelizeKeys(item, skipPaths, `${currentPath}[${index}]`)
    );
  }
  return obj;
}

function customDecamelizeKeys(
  obj: JsonObject | JsonArray,
  skipPaths: string[] = [],
  currentPath = ""
): JsonObject | JsonArray {
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    const result: JsonObject = {};
    for (const key in obj) {
      // eslint-disable-next-line no-prototype-builtins
      if (obj.hasOwnProperty(key)) {
        const newPath = currentPath ? `${currentPath}.${key}` : key;

        if (key === "data" || skipPaths.includes(newPath)) {
          result[key] = obj[key]; // Do not transform keys in skip paths
        } else if (key === "modelReportsGenerated") {
          // Mirror of the camelize side: decamelize the field name but leave the
          // data-keyed child keys (taxonomy/seed slugs) verbatim on the way out.
          const transformedKey = shouldTransform(key, humpsDecamelize);
          result[transformedKey] = obj[key];
        } else {
          const transformedKey = shouldTransform(key, humpsDecamelize);
          result[transformedKey] = customDecamelizeKeys(
            obj[key],
            skipPaths,
            newPath
          );
        }
      }
    }
    return result;
  } else if (Array.isArray(obj)) {
    return obj.map((item, index) =>
      customDecamelizeKeys(item, skipPaths, `${currentPath}[${index}]`)
    );
  }
  return obj;
}

export { customCamelizeKeys, customDecamelizeKeys };
