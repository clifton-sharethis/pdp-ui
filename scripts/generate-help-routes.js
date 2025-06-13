import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function prettifyTitle(title) {
  return (
    title
      // Convert kebab-case to spaces
      .replace(/-/g, " ")
      // Capitalize first letter of each word
      .replace(/\b\w/g, (char) => char.toUpperCase())
      // Keep certain words lowercase
      .replace(
        /\b(And|Or|The|Of|In|A|To|An|For|With|On|At|By|From|Up|Down)\b/g,
        (word) => word.toLowerCase()
      )
      // Special case for certain abbreviations
      .replace(/\b(api|url|uri|id|ui|ux|cdn|sql|aws)\b/gi, (word) =>
        word.toUpperCase()
      )
  );
}

function scanDirectory(directory, basePath = "/help") {
  const routes = [];
  const dirents = fs.readdirSync(directory, { withFileTypes: true });

  // Process directories first to maintain order
  dirents
    .filter((dirent) => dirent.isDirectory())
    .forEach((dirent) => {
      const fullPath = path.join(directory, dirent.name);
      const relativePath = path.join(basePath, dirent.name);
      const groupRoutes = scanDirectory(fullPath, relativePath);

      if (groupRoutes.length > 0) {
        routes.push({
          label: prettifyTitle(dirent.name),
          routes: groupRoutes,
        });
      }
    });

  // Then process files
  dirents
    .filter((dirent) => dirent.isFile() && /\.(md|mdx)$/.test(dirent.name))
    .forEach((dirent) => {
      routes.push({
        path: path
          .join(basePath, dirent.name.replace(/\.(md|mdx)$/, ""))
          .replace(/\\/g, "/"),
        label: prettifyTitle(dirent.name.replace(/\.(md|mdx)$/, "")),
      });
    });

  return routes;
}

// Generate the routes
const helpDirectory = path.resolve(__dirname, "..", "pdp-ui-help-submodule/help");
const routes = scanDirectory(helpDirectory);

// Generate the routes file
const routesContent = `// This file is auto-generated. Do not edit it manually.
import { type Routes } from "./types";

export const helpRoutes: Routes = ${JSON.stringify(routes, null, 2)};

export function getRoutes(): Routes {
  return helpRoutes;
}
`;

const outputPath = path.resolve(
  __dirname,
  "..",
  "src",
  "lib",
  "help-routes.generated.ts"
);
fs.writeFileSync(outputPath, routesContent);
console.log("Help routes generated successfully!");
