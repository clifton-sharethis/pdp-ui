export interface Route {
  readonly path: string;
  readonly label: string;
}

export interface RouteGroup {
  readonly label: string;
  readonly routes: ReadonlyArray<Route | RouteGroup>;
}

export type Routes = ReadonlyArray<Route | RouteGroup>;
