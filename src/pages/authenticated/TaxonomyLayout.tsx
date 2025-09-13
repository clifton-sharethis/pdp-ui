import { Network } from "lucide-react";
import { ReactNode } from "react";
import { Link } from "react-router";

import ListViewPageLayout from "@/components/ListViewPageLayout";

interface TaxonomyLayoutProps {
  header?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export default function TaxonomyLayout({
  header,
  children,
  footer,
}: TaxonomyLayoutProps) {
  return (
    <ListViewPageLayout
      header={
        <div className="flex flex-row items-center gap-4 w-full">
          <Link
            to="/taxonomy-management"
            className="text-h5 sb flex flex-row items-center gap-2 hover:text-royal-100 transition-colors no-underline"
          >
            <Network />
            Taxonomy Management
          </Link>
          <div className="flex-1 flex flex-row justify-end">{header}</div>
        </div>
      }
      footer={footer}
    >
      {children}
    </ListViewPageLayout>
  );
}
