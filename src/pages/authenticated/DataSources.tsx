import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Database } from "lucide-react";

import { Badge } from "@/components/Badge";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import SimpleTable, { Column } from "@/components/SimpleTable";
import { API } from "@/lib/services/api";
import { getUserToken } from "@/lib/services/request";
import { Datasource } from "@/models/Datasource";
import { useUserStore } from "@/stores/use-user-store";

export const DataSources = () => {
  const { currentOrganization } = useUserStore();
  const queryClient = useQueryClient();

  const dataSourcesQuery = useQuery<Datasource[]>({
    queryKey: ["data-sources", currentOrganization?._id],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-non-null-asserted-optional-chain
      const org = await API.getOrganization(currentOrganization?._id!);
      return org.dataSources.map((dataSource) => {
        return {
          ...dataSource,
          default: dataSource._id === org?.defaultDataSource?._id,
        };
      });
    },
    enabled: !!currentOrganization?._id,
  });

  const changeDataSourceMutation = useMutation({
    mutationFn: async (dataSourceId: string) => {
      queryClient.setQueryData(
        ["data-sources", currentOrganization?._id],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (data: any) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          return data.map((dataSource: any) => {
            return {
              ...dataSource,
              default: dataSource._id === dataSourceId,
            };
          });
        }
      );

      await API.updateOrganizationDefaultDataSource(dataSourceId);
      await getUserToken();
    },
    onError: () => {
      queryClient.invalidateQueries({
        queryKey: ["data-sources", currentOrganization?._id],
      });
    },
  });

  const columns: Column<Datasource>[] = [
    {
      key: "name",
      label: "Name",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      render: (_value, formatted: string, row: any) => {
        return (
          <div className="flex items-center gap-2">
            {formatted}
            {row.default ? (
              <Badge variant="default">Default</Badge>
            ) : currentOrganization?.role === "ADMIN" ? (
              <Badge
                variant="outline"
                className="group-hover/row:border-neutral-100 hover:border-neutral-100 cursor-pointer"
                onClick={() => {
                  changeDataSourceMutation.mutate(row._id);
                }}
              >
                Select as default
              </Badge>
            ) : null}
          </div>
        );
      },
    },
    {
      label: "Created At",
      key: "createdAt",
      headClassName: "whitespace-nowrap w-[150px]",
      cellClassName: "w-[150px]",
      format: (value: unknown) => dayjs(`${value}`).format("YYYY-MM-DD"),
    },
  ];
  console.log("dataSourcesQuery.data",dataSourcesQuery.data)
  return (
    <ListViewPageLayout
      header={
        <div className="flex flex-row items-center justify-between gap-2 w-full">
          <h2 className="text-h5 sb flex flex-row items-center gap-2">
            <Database />
            Data Sources
          </h2>
        </div>
      }
    >
      <SimpleTable<Datasource>
        stickyHeader
        loading={dataSourcesQuery.isLoading}
        columns={columns}
        data={dataSourcesQuery.data}
      />
    </ListViewPageLayout>
  );
};
