import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import { PackageCheck } from "lucide-react";

import ListViewPageLayout from "@/components/ListViewPageLayout";

dayjs.extend(RelativeTime);

export function DataPage() {
  return (
    <ListViewPageLayout header={<AudienceHeader />}>Content</ListViewPageLayout>
  );
}

function AudienceHeader() {
  return (
    <div className="flex flex-row items-center justify-between gap-4 w-full">
      <h2 className="text-h5 sb flex flex-row items-center gap-2">
        <PackageCheck />
        Data
      </h2>
    </div>
  );
}
