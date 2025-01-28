"use client";

import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { LandPlot } from "lucide-react";

import ListViewPageLayout from "@/components/ListViewPageLayout";
import SimpleTable from "@/components/SimpleTable";
import { API } from "@/lib/services/api";
import { useUserStore } from "@/stores/use-user-store";

const columns = [
  {
    key: "name",
    label: "Name",
  },
  {
    key: "createdBy.email",
    label: "Created By",
    format: (email: string) => {
      return email;
    },
  },
  {
    label: "Created At",
    key: "createdAt",
    headClassName: "whitespace-nowrap w-[150px]",
    cellClassName: "w-[150px]",
    format: (value: string | Date) => {
      return dayjs(value).format("DD-MM-YYYY");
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
      <SimpleTable
        className="h-[56px] bg-white"
        stickyHeader
        loading={destinationsQuery.isLoading}
        columns={columns}
        data={destinationsQuery.data}
      />
    </ListViewPageLayout>
  );
};
