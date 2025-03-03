import dayjs from "dayjs";
import { User } from "lucide-react";
import React, { useState } from "react";
import { useParams } from "react-router";

import { Badge } from "@/components/Badge";
import StorageUsageBadge from "@/components/DiskUsageBadge";
import SimpleTable from "@/components/SimpleTable";
import { SimpleTabs } from "@/components/SimpleTabs";
import StyledDateFromNow from "@/components/StyledDateFromNow";
import { Dataset } from "@/models/Dataset";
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
            {activeTab === TAB_COLUMNS && (
              <div>
                <SimpleTable<Dataset["columns"][number]>
                  columns={[
                    {
                      key: "name",
                      label: "Name",
                    },
                    {
                      key: "type",
                      label: "Type",
                    },
                    {
                      key: "description",
                      label: "Description",
                    },
                  ]}
                  data={[
                    {
                      name: "id",
                      type: "integer",
                      description: "Unique identifier",
                    },
                    {
                      name: "name",
                      type: "string",
                      description: "Name of the record",
                    },
                    {
                      name: "created_at",
                      type: "timestamp",
                      description: "Creation timestamp",
                    },
                    {
                      name: "status",
                      type: "string",
                      description: "Current status",
                    },
                    {
                      name: "value",
                      type: "float",
                      description: "Numeric value",
                    },
                  ]}
                />
              </div>
            )}
            {activeTab === TAB_HISTORY && (
              <div>
                <SimpleTable<Dataset["history"][number]>
                  columns={[
                    {
                      key: "timestamp",
                      label: "Timestamp",
                    },
                    {
                      key: "status",
                      label: "Status",
                      render: (value, formatted: string) => (
                        <Badge variant={value}>{formatted}</Badge>
                      ),
                    },
                    {
                      key: "size",
                      label: "Size",
                    },
                    {
                      key: "dataType",
                      label: "Data Type",
                    },
                    {
                      key: "uploadTime",
                      label: "Upload Time",
                      headClassName: "whitespace-nowrap w-[150px]",
                      cellClassName: "w-[150px]",
                      sortable: true,
                      render: (value) => (
                        <StyledDateFromNow value={dayjs(`${value}`).toDate()} />
                      ),
                    },
                    {
                      key: "updatedBy.email",
                      label: "Updated By",
                      sortable: true,
                      render: (_value, email: unknown) => {
                        return (
                          <div className="flex flex-row items-center gap-2">
                            <User size={16} />
                            <div>{`${email}`}</div>
                          </div>
                        );
                      },
                    },
                  ]}
                  data={[
                    {
                      timestamp: "2024-01-15 10:30:45",
                      status: "submitted",
                      size: "2.5 GB",
                      dataType: "CSV",
                      uploadTime: "2024-01-15 10:25:30",
                      updatedBy: {
                        email: "john.smith@example.com",
                      },
                    },
                    {
                      timestamp: "2024-01-14 15:20:10",
                      status: "processing",
                      size: "1.8 GB",
                      dataType: "JSON",
                      uploadTime: "2024-01-14 15:15:00",
                      updatedBy: {
                        email: "alice.johnson@example.com",
                      },
                    },
                    {
                      timestamp: "2024-01-13 09:45:22",
                      status: "processed",
                      size: "3.2 GB",
                      dataType: "Parquet",
                      uploadTime: "2024-01-13 09:40:15",
                      updatedBy: {
                        email: "bob.wilson@example.com",
                      },
                    },
                    {
                      timestamp: "2024-01-12 14:22:33",
                      status: "archived",
                      size: "1.5 GB",
                      dataType: "CSV",
                      uploadTime: "2024-01-12 14:20:00",
                      updatedBy: {
                        email: "sarah.davis@example.com",
                      },
                    },
                    {
                      timestamp: "2024-01-11 11:15:40",
                      status: "deleted",
                      size: "2.1 GB",
                      dataType: "JSON",
                      uploadTime: "2024-01-11 11:10:25",
                      updatedBy: {
                        email: "mike.brown@example.com",
                      },
                    },
                  ]}
                />
              </div>
            )}
            {activeTab === TAB_PERMISSIONS && <div>Permissions</div>}
          </div>
        </>
      )}
    </DatasetsLayout>
  );
};

export default DatasetDetailPage;
