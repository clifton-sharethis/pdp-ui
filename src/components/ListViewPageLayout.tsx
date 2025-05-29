import React from "react";

import { cn } from "@/lib/utils";

import Navbar from "./Navbar";

type Props = {
  header: React.ReactNode;
  headerClassName?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  footerClassName?: string;
};

/**
 * Renders:
 * - sticky navbar header
 * - main content
 * - and optional sticky footer.
 *
 * Obs:Assumes that the container has display flex with direction column.
 *
 * @param {Object} props - The component props
 * @param {React.ReactNode} props.header - Content to be rendered in the navbar header
 * @param {string} [props.headerClassName] - Optional additional CSS classes for the header
 * @param {React.ReactNode} props.children - The main content of the page
 * @param {React.ReactNode} [props.footer] - Optional footer content
 * @param {string} [props.footerClassName] - Optional additional CSS classes for the footer
 * @returns {React.ReactElement} A page layout with header, content, and optional footer
 */
export default function ListViewPageLayout({
  header,
  headerClassName,
  children,
  footer,
  footerClassName,
}: Props) {
  return (
    <>
      <Navbar className={cn("sticky top-0 left-0 z-30", headerClassName)}>
        {header}
      </Navbar>
      {children}
      {footer && (
        <footer
          className={cn("sticky left-0 bg-white z-10 p-4", footerClassName)}
        >
          {footer}
        </footer>
      )}
    </>
  );
}
