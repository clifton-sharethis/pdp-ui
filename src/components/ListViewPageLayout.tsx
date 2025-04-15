import React from "react";

import { cn } from "@/lib/utils";

import Navbar from "./Navbar";

type Props = {
  header: React.ReactNode;
  headerClassName?: string;
  children: React.ReactNode;
  contentClassName?: string;
  footer?: React.ReactNode;
  footerClassName?: string;
};

export default function ListViewPageLayout({
  header,
  headerClassName,
  children,
  contentClassName,
  footer,
  footerClassName,
}: Props) {
  return (
    <div className="relative flex-1 min-h-0 min-w-0 h-full w-full overflow-auto flex flex-col">
      <Navbar className={cn("sticky top-0 left-0 mb-2 z-30", headerClassName)}>
        {header}
      </Navbar>
      <div className={cn("flex-1 p-4", contentClassName)}>{children}</div>
      {footer && (
        <footer
          className={cn(
            "sticky bottom-0 left-0 bg-white z-10 px-4 py-4 h-[72px]",
            footerClassName
          )}
        >
          {footer}
        </footer>
      )}
    </div>
  );
}
