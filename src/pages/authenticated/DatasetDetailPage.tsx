import dayjs from "dayjs";
import React, { useState } from "react";
import { useParams } from "react-router";

import { Badge } from "@/components/Badge";
import StorageUsageBadge from "@/components/DiskUsageBadge";
import { SimpleTabs } from "@/components/SimpleTabs";
import StyledDateFromNow from "@/components/StyledDateFromNow";
import { useDatasetQuery } from "@/queries/dataset";

import {
  TabItem,
  TABS,
  TAB_SETTINGS,
  TAB_COLUMNS,
  TAB_HISTORY,
  TAB_PERMISSIONS,
} from "./DatasetDetailTabs.config";
import DatasetsLayout from "./DatasetsLayout";

const DatasetDetailPage: React.FC = () => {
  const params = useParams();
  const datasetId = params.id as string;

  const { data: dataset, isLoading } = useDatasetQuery(datasetId);

  const [activeTab, setActiveTab] = useState<TabItem>(TAB_SETTINGS);

  return (
    <DatasetsLayout>
      {isLoading && <h2 className="text-h4">Loading...</h2>}
      {!isLoading && !dataset && <h2 className="text-h4">Dataset not found</h2>}
      {!isLoading && dataset && (
        <>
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
          <SimpleTabs<TabItem>
            options={TABS}
            active={activeTab}
            onClick={setActiveTab}
          />
          <div className="w-full overflow-auto">
            {activeTab === TAB_SETTINGS && <div>Settings</div>}
            {activeTab === TAB_COLUMNS && <div>Columns</div>}
            {activeTab === TAB_HISTORY && <div>History</div>}
            {activeTab === TAB_PERMISSIONS && <div>Permissions</div>}
          </div>
        </>
      )}
    </DatasetsLayout>
  );
};

export default DatasetDetailPage;
