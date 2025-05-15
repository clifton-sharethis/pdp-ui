import { Database } from "lucide-react";
import React from "react";

import ListViewPageLayout from "@/components/ListViewPageLayout";

interface DatasetsLayoutProps {
  header?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const DatasetsLayout: React.FC<DatasetsLayoutProps> = ({
  header,
  children,
  footer,
}) => {
  return (
    <ListViewPageLayout
      header={header || <DatasetsPageHeader />}
      headerClassName="mb-0"
      footer={footer}
      contentClassName="p-0"
    >
      <div className="flex flex-row gap-0 h-full [&>*]:px-4 [&>*]:py-6">
        <div className="flex flex-col gap-2 flex-1">{children}</div>
      </div>
    </ListViewPageLayout>
  );
};

function DatasetsPageHeader() {
  return (
    <div className="flex flex-row items-center justify-between gap-4 w-full">
      <h2 className="text-h5 sb flex flex-row items-center gap-2">
        <Database />
        Data
      </h2>
    </div>
  );
}

export default DatasetsLayout;
