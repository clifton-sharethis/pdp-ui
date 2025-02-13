import React from "react";

import Navbar from "./Navbar";

type Props = {
  header: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

export default function ListViewPageLayout({
  header,
  footer,
  children,
}: Props) {
  return (
    <div className="relative flex-1 min-h-0 min-w-0 h-full w-full overflow-auto flex flex-col">
      <Navbar className="sticky top-0 left-0 mb-2">{header}</Navbar>
      <div className="flex-1 p-4">{children}</div>
      {footer && (
        <footer className="sticky bottom-0 left-0 bg-white z-10 px-4 py-4 h-[72px]">
          {footer}
        </footer>
      )}
    </div>
  );
}
