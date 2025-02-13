import { MDXProvider } from "@mdx-js/react";
import { type ReactNode } from "react";

import { components } from "./mdx-components";

interface MDXContentProviderProps {
  children: ReactNode;
}

export function MDXContentProvider({ children }: MDXContentProviderProps) {
  return <MDXProvider components={components}>{children}</MDXProvider>;
}
