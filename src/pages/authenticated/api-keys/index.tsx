import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import dayjs from "dayjs";
import { BookOpen, Copy, Download, Info, Server, Trash } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

import Button from "@/components/Button";
import Navbar from "@/components/Navbar";
import SimpleTable from "@/components/SimpleTable";
import SimpleTooltip from "@/components/SimpleTooltip";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { API } from "@/lib/services/api";
import triggerDownload from "@/lib/utils/triggerDownload";
import { ClientKey } from "@/models/ClientKey";
import { ROLE_ADMIN } from "@/models/Organization";
import { useUserStore } from "@/stores/use-user-store";

import ClientKeyDownloadModal from "../organization/ClientKeyDownloadModal";
import GenerateClientKeyModal from "../organization/GenerateClientKeyModal";

const copyToClipboard = (text: string) => {
  navigator.clipboard.writeText(text).then(
    () => toast.success("Successfully copied the value."),
    () => toast.error("Error while copying the value.")
  );
};

export function ApiKeysPage() {
  const queryClient = useQueryClient();
  const confirm = useConfirmDialog();
  const { currentOrganization: userCurrentOrg } = useUserStore();
  const [generateClientKeyModalOpen, setGenerateClientKeyModalOpen] =
    useState(false);
  const [generatedClientKey, setGeneratedClientKey] =
    useState<ClientKey | null>(null);
  const [isDownloadingSpec, setIsDownloadingSpec] = useState(false);

  const { data } = useCurrentOrganization();
  const currentOrganization = data?.organization;

  const activeClientKeys = useQuery({
    queryKey: [
      "organizations",
      "active",
      "clientkeys",
      currentOrganization?._id,
    ],
    queryFn: () => API.getOrganizationClientKeys(currentOrganization!._id),
    enabled: !!currentOrganization?._id,
    placeholderData: keepPreviousData,
    select: (data) =>
      data
        .filter((item) => !item.deleted)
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

      confirm({
        title: "Confirm Delete Action",
        description: `You are about to delete the Client Secret "${clientKey.name}".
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

  const handleDownloadSpec = async () => {
    setIsDownloadingSpec(true);
    try {
      const spec = await API.getOpenApiSpec();
      const blob = new Blob([JSON.stringify(spec, null, 2)], {
        type: "application/json",
      });
      triggerDownload(blob, "openapi.json");
    } catch {
      toast.error("Failed to download OpenAPI spec.");
    } finally {
      setIsDownloadingSpec(false);
    }
  };


  if (!currentOrganization) {
    return null;
  }

  const isAdmin = userCurrentOrg?.role === ROLE_ADMIN;

  const clientActiveKeysColumns = [
    {
      label: "Name",
      key: "name",
      headClassName: "w-full",
      cellClassName: "w-full",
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
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-h5 sb">API Keys</h2>
            <SimpleTooltip value="API keys used for OAuth authentication.">
              <Info className="cursor-help text-neutral-300" size={16} />
            </SimpleTooltip>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/api-docs"
              className="flex items-center gap-1 text-sm text-royal hover:underline"
            >
              <BookOpen size={14} />
              API Documentation
            </Link>
            <SimpleTooltip value="Download openapi.json">
              <button
                onClick={handleDownloadSpec}
                disabled={isDownloadingSpec}
                className="flex items-center gap-1 text-sm text-royal hover:underline disabled:opacity-50"
              >
                <Download size={14} />
                {isDownloadingSpec ? "Downloading..." : "Download API Spec"}
              </button>
            </SimpleTooltip>
            <a
              href="https://mcp.predactiv.com"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-sm text-royal hover:underline"
            >
              <Server size={14} />
              MCP Server
            </a>
          </div>
        </div>
      </Navbar>

      <div className="px-7 py-8 space-y-4">
        <div className="border border-neutral-400 rounded-lg p-6 space-y-4">
          <div className="flex flex-row gap-8 items-start m-4 px-0.5">
            <div className="flex-1">
              <h2 className="text-h5 sb">List of API Keys</h2>
            </div>
            <div className="flex flex-row items-center gap-2">
              {isAdmin && (
                <Button preset="royal" onClick={handleGenerateClientKey}>
                  Create New API Key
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
              emptyMessage="No API Keys"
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
