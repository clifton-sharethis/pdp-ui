import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import dayjs from "dayjs";
import { Copy, Trash } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import Button from "@/components/Button";
import Navbar from "@/components/Navbar";
import Select from "@/components/Select";
import SimpleTable from "@/components/SimpleTable";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { API } from "@/lib/services/api";
import { ClientKey } from "@/models/ClientKey";
import { ROLE_ADMIN } from "@/models/Organization";
import { useUserStore } from "@/stores/use-user-store";

import ClientKeyDownloadModal from "../organization/ClientKeyDownloadModal";
import GenerateClientKeyModal from "../organization/GenerateClientKeyModal";
import SimpleTooltip from "@/components/SimpleTooltip";

const copyToClipboard = (text: string) => {
  navigator.clipboard.writeText(text).then(
    () => toast.success("Successfully copied the value."),
    () => toast.error("Error while copying the value.")
  );
};

type ClientTypeFilter = "all" | "confidential" | "public";

const clientTypeFilterOptions: Array<{
  label: string;
  value: ClientTypeFilter;
}> = [
  { label: "All Types", value: "all" },
  { label: "Confidential", value: "confidential" },
  { label: "Public", value: "public" },
];

export function ApiKeysPage() {
  const queryClient = useQueryClient();
  const confirm = useConfirmDialog();
  const { currentOrganization: userCurrentOrg } = useUserStore();
  const [generateClientKeyModalOpen, setGenerateClientKeyModalOpen] =
    useState(false);
  const [generatedClientKey, setGeneratedClientKey] =
    useState<ClientKey | null>(null);
  const [clientTypeFilter, setClientTypeFilter] =
    useState<ClientTypeFilter>("all");

  const { data } = useCurrentOrganization();
  const currentOrganization = data?.organization;

  const activeClientKeys = useQuery({
    queryKey: [
      "organizations",
      "active",
      "clientkeys",
      currentOrganization?._id,
      clientTypeFilter,
    ],
    queryFn: () =>
      API.getOrganizationClientKeys(
        currentOrganization!._id,
        clientTypeFilter === "all" ? undefined : clientTypeFilter
      ),
    enabled: !!currentOrganization?._id,
    placeholderData: keepPreviousData,
    select: (data) =>
      data
        .filter((item) => !item.deleted)
        .filter(
          (item) =>
            clientTypeFilter === "all" || item.clientType === clientTypeFilter
        )
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
  });

  const deleteClientKey = useMutation({
    mutationKey: [
      "organizations",
      "delete-key",
      "clientkeys",
      currentOrganization?._id,
    ],
    mutationFn: (clientKeyId: string) =>
      API.deleteOrganizationClientKey(clientKeyId, currentOrganization!._id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [
          "organizations",
          "active",
          "clientkeys",
          currentOrganization?._id,
        ],
      });
      toast.success("Client Secret deleted successfully.");
    },
    onError: () => {
      toast.error("Failed to delete Client key, please try again.");
    },
  });

  const handleActiveClientKeysActions = (
    actionId: string,
    clientKey: ClientKey
  ) => {
    if (actionId === "delete-client-key") {
      const typeInfo =
        clientKey.clientType === "public"
          ? `Type: Public${clientKey.expiresAt ? ` (expires ${dayjs(clientKey.expiresAt).format("YYYY-MM-DD")})` : ""}`
          : "Type: Confidential";

      confirm({
        title: "Confirm Delete Action",
        description: `You are about to delete the Client Secret "${clientKey.name}" (${typeInfo}).
                      This action cannot be undone.
                      Are you sure you want to proceed?`,
        onConfirm: async () => {
          await deleteClientKey.mutateAsync(clientKey.clientId);
        },
      });
    }
  };

  const handleGenerateClientKey = async () => {
    setGenerateClientKeyModalOpen(true);
  };

  if (!currentOrganization) {
    return null;
  }

  const isAdmin = userCurrentOrg?.role === ROLE_ADMIN;

  const getClientTypeBadge = (clientType: string) => {
    const isConfidential = clientType === "confidential";
    const intentClassName = isConfidential
      ? "border border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B]"
      : "border border-[#F0CF66] bg-[#FFF7D6] text-[#8A5A00]";

    return (
      <span
        className={`inline-flex w-max max-w-full shrink-0 items-center rounded-md px-2.5 py-1 text-xs leading-none text-center antialiased font-semibold ${intentClassName}`}
      >
        {isConfidential ? "Confidential" : "Public"}
      </span>
    );
  };

  const clientActiveKeysColumns = [
    {
      label: "Name",
      key: "name",
      headClassName: "w-full",
      cellClassName: "w-full",
    },
    {
      label: "Client Type",
      key: "clientType",
      headClassName: "w-32",
      cellClassName: "w-32",
      render: (_value: unknown, _formatted: string, row: ClientKey) => {
        return getClientTypeBadge(row.clientType);
      },
    },
    {
      label: "Client Id",
      key: "clientId",
      headClassName: "w-full",
      cellClassName: "w-full",
      render: (_value: unknown, _formatted: string, row: ClientKey) => {
        return (
          <div className="flex items-center gap-2">
            <span className="truncate">{row.clientId}</span>
            <SimpleTooltip value="Copy">
              <Copy
                className="cursor-pointer flex-shrink-0"
                size={16}
                onClick={() => copyToClipboard(row.clientId)}
              />
            </SimpleTooltip>
          </div>
        );
      },
    },
    {
      label: "Client Secret",
      key: "clientSecret",
      headClassName: "w-full",
      cellClassName: "w-full",
      render: (_value: unknown, _formatted: string, row: ClientKey) => {
        if (!row.clientSecret) {
          return <span className="text-neutral-400">—</span>;
        }
        return <span className="truncate">{row.clientSecret}</span>;
      },
    },
    {
      label: "Expires",
      key: "expiresAt",
      headClassName: "w-40",
      cellClassName: "w-40",
      render: (_value: unknown, _formatted: string, row: ClientKey) => {
        if (!row.expiresAt)
          return <span className="text-neutral-400">Never</span>;

        const expiresAt = dayjs(row.expiresAt);
        const now = dayjs();
        const daysUntilExpiry = expiresAt.diff(now, "day");
        const isExpiringSoon = daysUntilExpiry <= 7;

        return (
          <span className={isExpiringSoon ? "text-yellow-400" : ""}>
            {expiresAt.format("YYYY-MM-DD")}
            {isExpiringSoon && " (soon)"}
          </span>
        );
      },
    },
    {
      label: "Created By",
      key: "createdBy",
      headClassName: "w-full",
      cellClassName: "w-full",
    },
    {
      label: "Created At",
      key: "createdAt",
      headClassName: "w-full",
      cellClassName: "w-full",
      format: (value: unknown) => dayjs(`${value}`).format("YYYY-MM-DD"),
    },
  ];

  const clientActiveKeysActions = isAdmin
    ? [
        {
          id: "delete-client-key",
          icon: <Trash />,
          tooltip: "Delete client key",
        },
      ]
    : undefined;

  return (
    <>
      <Navbar>
        <h2 className="text-h5 sb">API Keys</h2>
      </Navbar>

      <div className="px-7 py-8 space-y-4">
        <div className="border border-neutral-400 rounded-lg p-6 space-y-4">
          <div className="flex flex-row gap-8 items-start m-4 px-0.5">
            <div className="flex flex-col gap-3">
              <h2 className="text-h5 sb">Client Secret Management</h2>
              <Select
                className="min-w-44 border border-neutral-400 !rounded-md text-sm"
                options={clientTypeFilterOptions}
                value={clientTypeFilterOptions.find(
                  (option) => option.value === clientTypeFilter
                )}
                onChange={({ value }: { value: ClientTypeFilter }) =>
                  setClientTypeFilter(value)
                }
              />
            </div>
            <div className="flex-1" />
            <div className="flex flex-row items-center gap-2">
              {isAdmin && (
                <Button preset="royal" onClick={handleGenerateClientKey}>
                  Generate New Client Secret
                </Button>
              )}
            </div>
          </div>

          <div className="w-full overflow-auto">
            <SimpleTable
              columns={clientActiveKeysColumns}
              data={activeClientKeys.data || []}
              actions={clientActiveKeysActions}
              loading={activeClientKeys.isPending}
              error={
                activeClientKeys.isError
                  ? "There was an error while fetching client keys."
                  : undefined
              }
              emptyMessage="No Client Secrets"
              onActionTrigger={handleActiveClientKeysActions}
            />
          </div>
        </div>
      </div>

      <GenerateClientKeyModal
        open={generateClientKeyModalOpen}
        onOpenChange={(newOpenValue) =>
          setGenerateClientKeyModalOpen(newOpenValue)
        }
        onGenerated={(key) => {
          setGeneratedClientKey(key);
          toast.success("API Key generated successfully.");
        }}
      />
      <ClientKeyDownloadModal
        open={!!generatedClientKey}
        keyData={generatedClientKey}
        onOpenChange={(newOpenValue) => {
          if (!newOpenValue) {
            setGeneratedClientKey(null);
          }
        }}
      />
    </>
  );
}
