import { type Route, type RouteGroup, type Routes } from "./types";

function prettifyTitle(title: string): string {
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

async function loadRoutes(): Promise<Routes> {
  // In development, use Vite's import.meta.glob to scan for MDX files
  if (import.meta.env.DEV) {
    const mdxFiles = import.meta.glob("/pdp-ui-help-submodule/help/**/*.mdx", { eager: true });
    const mdFiles = import.meta.glob("/pdp-ui-help-submodule/help/**/*.md", { eager: true });
    const allFiles = { ...mdxFiles, ...mdFiles };

    // Convert the glob result into our routes structure
    const routeMap = new Map<string, Array<Route>>();

    Object.keys(allFiles).forEach((file) => {
      const parts = file.replace("/pdp-ui-help-submodule/help/", "").split("/");
      const fileName = parts.pop()!;
      const dirPath = parts.join("/");
      const route: Route = {
        path: `/help/${parts.join("/")}/${fileName.replace(/\.(md|mdx)$/, "")}`,
        label: prettifyTitle(fileName.replace(/\.(md|mdx)$/, "")),
      };

      if (parts.length === 0) {
        // Root level files
        if (!routeMap.has("root")) {
          routeMap.set("root", []);
        }
        routeMap.get("root")!.push(route);
      } else {
        // Nested files
        if (!routeMap.has(dirPath)) {
          routeMap.set(dirPath, []);
        }
        routeMap.get(dirPath)!.push(route);
      }
    });

    // Convert the map into our final routes structure
    const routes = Array.from(routeMap.entries())
      .filter(([key]) => key !== "root")
      .map(([key, routes]) => ({
        label: prettifyTitle(key.split("/").pop()!),
        routes,
      })) as Array<Route | RouteGroup>;

    // Add root level files at the end
    const rootRoutes = routeMap.get("root");
    if (rootRoutes?.length) {
      routes.push(...rootRoutes);
    }

    return routes;
  }

  // In production, try to use the pre-generated routes
  try {
    const { helpRoutes } = await import("./help-routes.generated");
    return helpRoutes;
  } catch {
    // Fallback to empty routes if generated file doesn't exist
    return [];
  }
}

let routesPromise: Promise<Routes> | null = null;

export async function getRoutes(): Promise<Routes> {
  if (!routesPromise) {
    routesPromise = loadRoutes();
  }
  return routesPromise;
}
