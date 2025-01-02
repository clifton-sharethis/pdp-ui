import { cache } from "react";
import fs from "fs";
import path from "path";

export interface Route {
  readonly path: string;
  readonly label: string;
}

export interface RouteGroup {
  readonly label: string;
  readonly routes: ReadonlyArray<Route | RouteGroup>;
}

export type Routes = ReadonlyArray<Route | RouteGroup>;

function prettifyTitle(title: string): string {
  return title
    .replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .replace(/\b(?:And|Or|The|Of|In|A|To|An|a|o)\b/g, (word) => word.toLowerCase());
}

const getDevRoutes = cache((directory: string, basePath = "/help"): Routes => {
  const dirents = fs.readdirSync(directory, { withFileTypes: true });
  const routes: Array<Route | RouteGroup> = [];

  dirents.forEach((dirent) => {
    const fullPath = path.join(directory, dirent.name);
    const relativePath = path.join(basePath, dirent.name.replace(/\.(md|mdx)$/, ""));

    if (dirent.isDirectory()) {
      const groupRoutes = getDevRoutes(fullPath, relativePath);
      if (groupRoutes.length > 0) {
        routes.push({
          label: prettifyTitle(dirent.name),
          routes: groupRoutes,
        });
      }
    } else if (dirent.isFile() && /\.(md|mdx)$/.test(dirent.name)) {
      routes.push({
        path: relativePath,
        label: prettifyTitle(dirent.name.replace(/\.(md|mdx)$/, "")),
      });
    }
  });

  return routes as Routes;
});

export const getRoutes = cache(async (): Promise<Routes> => {
  if (process.env.NODE_ENV === "development") {
    const guidesDirectory = path.join(process.cwd(), "help");
    return getDevRoutes(guidesDirectory);
  }

  try {
    // In production, import the pre-computed routes
    const { routes } = await import("./help-routes.generated");
    return routes;
  } catch (error) {
    // Fallback to dev routes if generated file doesn't exist
    const guidesDirectory = path.join(process.cwd(), "help");
    return getDevRoutes(guidesDirectory);
  }
});
