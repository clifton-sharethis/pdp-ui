import fs from "fs";
import path from "path";

import { type Route, type RouteGroup, type Routes } from "../src/lib/types";

function prettifyTitle(title: string): string {
  return title
    .replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .replace(/\b(?:And|Or|The|Of|In|A|To|An|a|o)\b/g, (word) =>
      word.toLowerCase()
    );
}

function scanDirectory(directory: string, basePath = "/help"): Routes {
  const routes: Array<Route | RouteGroup> = [];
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

function generateRoutes() {
  const helpDirectory = path.join(process.cwd(), "help");
  const routes = scanDirectory(helpDirectory);

  // Generate the routes file
  const routesContent = `// This file is auto-generated. Do not edit it manually.
import { type Routes } from "./types";

export const helpRoutes: Routes = ${JSON.stringify(routes, null, 2)};

export function getRoutes(): Routes {
  return helpRoutes;
}
`;

  const outputPath = path.join(
    process.cwd(),
    "src",
    "lib",
    "help-routes.generated.ts"
  );
  fs.writeFileSync(outputPath, routesContent);
  console.log("Help routes generated successfully!");
}

generateRoutes();
