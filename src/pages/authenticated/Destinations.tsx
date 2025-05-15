import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { LandPlot } from "lucide-react";

import ListViewPageLayout from "@/components/ListViewPageLayout";
import SimpleTable, { Column } from "@/components/SimpleTable";
import { API } from "@/lib/services/api";
import { Destination } from "@/models/Destination";
import { useUserStore } from "@/stores/use-user-store";

const columns: Column<Destination>[] = [
  {
    key: "name",
    label: "Name",
  },
  {
    key: "createdBy.email",
    label: "Created By",
  },
  {
    label: "Created At",
    key: "createdAt",
    headClassName: "whitespace-nowrap w-[150px]",
    cellClassName: "w-[150px]",
    format: (value) => {
      return dayjs(`${value}`).format("YYYY-MM-DD");
    },
  },
];

export const Destinations = () => {
  const { currentOrganization } = useUserStore();

  const destinationsQuery = useQuery({
    queryKey: ["destinations", currentOrganization?._id],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-non-null-asserted-optional-chain
      const org = await API.getOrganization(currentOrganization?._id!);
      return org.destinations;
    },
    enabled: !!currentOrganization?._id,
  });

  return (
    <ListViewPageLayout
      header={
        <h2 className="text-h5 sb flex flex-row items-center gap-2">
          <LandPlot />
          Destinations
        </h2>
      }
    >
      <SimpleTable<Destination>
        className="h-[56px] bg-white"
        stickyHeader
        loading={destinationsQuery.isLoading}
        columns={columns}
        data={destinationsQuery.data}
      />
    </ListViewPageLayout>
  );
};
