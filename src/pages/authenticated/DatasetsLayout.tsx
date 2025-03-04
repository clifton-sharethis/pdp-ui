import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Database, Ellipsis, Plus } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import {
  ClickCard,
  ClickCardContent,
  ClickCardTrigger,
} from "@/components/ClickCard";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import { Button } from "@/components/ShadcnButton";
import CollapsibleSidebarItem from "@/components/Sidebar/CollapsibleSidebarItem";
import {
  SidebarGroup,
  SidebarGroupContent,
} from "@/components/Sidebar/SidebarGroup";
import { SidebarGroupItem } from "@/components/Sidebar/SidebarGroupItem";
import SidebarItem, {
  SidebarItemProps,
} from "@/components/Sidebar/SidebarItem";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { API } from "@/lib/services/api";
import { Dataset } from "@/models/Dataset";
import {
  getDatasetsListQueryKey,
  getDatasetsQueryKey,
  useDatasetsListQuery,
} from "@/queries/dataset";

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
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { query: datasetsListQuery } = useDatasetsListQuery();

  const confirm = useConfirmDialog();

  const [datasetPopoverOpenId, setDatasetPopoverOpenId] = useState<
    string | null
  >(null);

  const deleteDatasetMutation = useMutation({
    mutationFn: (datasetId: string) => API.deleteDataset(datasetId),
    onError: () => {
      toast.error("Failed to delete dataset, please try again.");
    },
    onSuccess: () => {
      toast.success("Dataset deleted successfully");
      queryClient.invalidateQueries({
        queryKey: getDatasetsQueryKey(),
      });
      navigate("/datasets");
    },
  });

  const newDatasetMutation = useMutation({
    mutationFn: (dataset: Dataset) => API.createDataset(dataset),
    onSuccess: (data) => {
      toast.success("Dataset created successfully");
      queryClient.invalidateQueries({
        queryKey: getDatasetsListQueryKey(),
      });
      navigate(`/datasets/${data._id}`);
    },
  });

  function handleNewDataset() {
    newDatasetMutation.mutate({
      name: `${dayjs().format("YYYY-MM-DD HH:mm:ss")}`,
    } as Dataset);
  }

  function handleDeleteDataset(datasetId: string) {
    return deleteDatasetMutation.mutate(datasetId);
  }

  return (
    <ListViewPageLayout
      header={header || <DatasetsPageHeader />}
      headerClassName="mb-0"
      footer={footer}
      contentClassName="p-0"
    >
      <div className="flex flex-row gap-0 h-full [&>*]:px-4 [&>*]:py-6">
        <aside className="min-w-[250px] border-r h-full !px-2 flex flex-col gap-2">
          <CollapsibleSidebarItem label="My Data" open href="/datasets">
            <SidebarGroup className="pr-0">
              <SidebarGroupContent>
                <SidebarGroupItem
                  variant="subitem"
                  className="italic"
                  icon={<Plus size={16} />}
                  onClick={handleNewDataset}
                >
                  New Dataset
                </SidebarGroupItem>
                {datasetsListQuery.data?.items.map((dataset: Dataset) => (
                  <div className="flex flex-row items-center gap-2 relative">
                    <SidebarGroupItem
                      variant="subitem"
                      key={dataset._id}
                      className="flex flex-row items-center justify-between flex-1"
                      href={`/datasets/${dataset._id}`}
                    >
                      {dataset.name}
                    </SidebarGroupItem>
                    <ClickCard
                      open={dataset._id === datasetPopoverOpenId}
                      onOpenChange={(open) => {
                        if (open) {
                          setDatasetPopoverOpenId(dataset._id);
                        } else {
                          setDatasetPopoverOpenId(null);
                        }
                      }}
                    >
                      <ClickCardTrigger asChild>
                        <Button
                          className="absolute right-0 top-0 rounded-md w-8 h-8"
                          variant="ghost"
                          size="icon"
                        >
                          <Ellipsis size={16} />
                        </Button>
                      </ClickCardTrigger>
                      <ClickCardContent
                        side={"right"}
                        align={"start"}
                        sideOffset={12}
                        ghostOffset={16}
                        className="w-[280px]"
                      >
                        <PopoverMenuItem
                          disabled
                          onClick={() => {
                            setDatasetPopoverOpenId(null);
                            confirm({
                              title: "Clone Dataset",
                              description: `You are about to clone the dataset "${dataset.name}".
This will create a new dataset with the same data and metadata.
Are you sure you want to proceed?`,
                              onConfirm: async () => {
                                // try {
                                //   await removeConversation(conversation);
                                //   toast.success(
                                //     "Conversation deleted successfully"
                                //   );
                                // } catch {
                                //   toast.error("Failed to delete conversation");
                                // }
                              },
                            });
                          }}
                        >
                          Clone
                        </PopoverMenuItem>
                        <PopoverMenuItem
                          disabled
                          onClick={() => {
                            setDatasetPopoverOpenId(null);
                            confirm({
                              title: "Archive Dataset",
                              description: `You are about to archive the dataset "${dataset.name}".
This dataset contains ${dataset.size || "unknown amount"} of data and will no longer be actively accessible.
Are you sure you want to proceed?`,
                              onConfirm: async () => {
                                // try {
                                //   await removeConversation(conversation);
                                //   toast.success(
                                //     "Conversation deleted successfully"
                                //   );
                                // } catch {
                                //   toast.error("Failed to delete conversation");
                                // }
                              },
                            });
                          }}
                        >
                          Archive
                        </PopoverMenuItem>
                        <PopoverMenuItem
                          onClick={() => {
                            setDatasetPopoverOpenId(null);
                            confirm({
                              title: "Delete Dataset",
                              description: `You are about to delete the dataset "${dataset.name}".
This action is irreversible and will permanently remove the dataset from your account.
Are you sure you want to proceed?`,
                              onConfirm: () => {
                                return handleDeleteDataset(dataset._id);
                              },
                            });
                          }}
                        >
                          Delete
                        </PopoverMenuItem>
                      </ClickCardContent>
                    </ClickCard>
                  </div>
                ))}
              </SidebarGroupContent>
            </SidebarGroup>
          </CollapsibleSidebarItem>
        </aside>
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

function PopoverMenuItem({ children, ...props }: SidebarItemProps) {
  return (
    <SidebarItem
      variant="subitem"
      className="text-sm rounded-md font-normal min-h-0 truncate"
      {...props}
    >
      {children}
    </SidebarItem>
  );
}

export default DatasetsLayout;
