import dayjs from "dayjs";
import React from "react";
import { useParams } from "react-router";

import { Badge } from "@/components/Badge";
import StorageUsageBadge from "@/components/DiskUsageBadge";
import StyledDateFromNow from "@/components/StyledDateFromNow";
import { useDatasetQuery } from "@/queries/dataset";

import DatasetsLayout from "./DatasetsLayout";

const DatasetDetailPage: React.FC = () => {
  const params = useParams();
  const datasetId = params.id as string;

  const { data: dataset, isLoading } = useDatasetQuery(datasetId);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!dataset) {
    return <div>Dataset not found</div>;
  }

  return (
    <DatasetsLayout>
      <div className="flex flex-row items-center justify-start gap-4 w-full mb-4">
        <h2 className="text-h4">{`My Data > ${dataset.name}`}</h2>
        <div className="flex flex-row items-center gap-2">
          <Badge
            className="flex flex-row items-center gap-1 py-1.5"
            variant="gray"
          >
            <StyledDateFromNow value={dayjs(dataset?.createdAt).toDate()} />
          </Badge>
          <StorageUsageBadge usedBytes={dataset?.size || null} />
        </div>
      </div>
    </DatasetsLayout>
  );
};

export default DatasetDetailPage;
