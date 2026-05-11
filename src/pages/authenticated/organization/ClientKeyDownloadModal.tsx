import { Copy } from "lucide-react";
import React from "react";
import dayjs from "dayjs";
import { toast } from "sonner";

import Button from "@/components/Button";
import Modal, { ModalProps } from "@/components/Modal";
import downloadCSV from "@/lib/downloadCSV";
import { ClientKey } from "@/models/ClientKey";

interface ClientKeyDownloadModalProps extends Omit<ModalProps, "children"> {
  keyData: ClientKey | null;
}

const ClientKeyDownloadModal: React.FC<ClientKeyDownloadModalProps> = ({
  keyData,
  onOpenChange,
  ...props
}) => {
  const handleCopyClientId = () => {
    if (!keyData) return;
    navigator.clipboard.writeText(keyData.clientId).then(
      () => toast.success("Successfully copied the value."),
      () => toast.error("Error while copying the value.")
    );
  };

  const handleCopyAccessKey = () => {
    if (!keyData?.accessKey) return;
    navigator.clipboard.writeText(keyData.accessKey).then(
      () => toast.success("Successfully copied the value."),
      () => toast.error("Error while copying the value.")
    );
  };

  const handleCopyClientSecret = () => {
    if (!keyData?.clientSecret) return;
    navigator.clipboard.writeText(keyData.clientSecret).then(
      () => toast.success("Successfully copied the value."),
      () => toast.error("Error while copying the value.")
    );
  };

  const handleDownload = () => {
    if (!keyData) return;

    const headers = ["name", "clientId", "clientSecret"];
    const data = [[keyData.name, keyData.clientId, keyData.clientSecret || ""]];

    downloadCSV(headers, data, `${keyData.name}-oauth-client-credentials`);
  };

  const isConfidential = keyData?.clientType === "confidential";

  return (
    <Modal
      className="text-neutral-200"
      wrapperClassName="max-w-2xl"
      title="Client Credentials Generated"
      description="Save these credentials now. They will not be shown again."
      onOpenChange={onOpenChange}
      {...props}
    >
      <div className="flex flex-col gap-4">
        {isConfidential && (
          <p className="text-sm text-mint">
            Never expose client secrets in client-side code.
          </p>
        )}

        <div className="rounded-md border border-neutral-400 px-4 py-3">
          <div className="mb-1 text-sm font-semibold text-neutral-300">
            Client ID
          </div>
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-sm">
              {keyData?.clientId}
            </span>
            <button
              type="button"
              aria-label="Copy client ID"
              className="text-neutral-300 transition-colors hover:text-white"
              onClick={handleCopyClientId}
            >
              <Copy size={18} />
            </button>
          </div>
        </div>

        {keyData?.accessKey && (
          <div className="rounded-md border border-neutral-400 px-4 py-3">
            <div className="mb-1 text-sm font-semibold text-neutral-300">
              Access Key
            </div>
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm">
                {keyData.accessKey}
              </span>
              <button
                type="button"
                aria-label="Copy access key"
                className="text-neutral-300 transition-colors hover:text-white"
                onClick={handleCopyAccessKey}
              >
                <Copy size={18} />
              </button>
            </div>
          </div>
        )}

        {keyData?.clientSecret && (
          <div className="rounded-md border border-neutral-400 px-4 py-3">
            <div className="mb-1 text-sm font-semibold text-neutral-300">
              Client Secret
            </div>
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm">
                {keyData.clientSecret}
              </span>
              <button
                type="button"
                aria-label="Copy client secret"
                className="text-neutral-300 transition-colors hover:text-white"
                onClick={handleCopyClientSecret}
              >
                <Copy size={18} />
              </button>
            </div>
          </div>
        )}

        {!isConfidential && keyData?.expiresAt && (
          <div className="text-sm text-neutral-400">
            This key expires on {dayjs(keyData.expiresAt).format("YYYY-MM-DD")}.
            You will need to regenerate it after expiration.
          </div>
        )}

        <div className="pt-2 flex flex-row justify-end">
          <Button onClick={handleDownload}>Download OAuth Client Credentials</Button>
        </div>
      </div>
    </Modal>
  );
};

export default ClientKeyDownloadModal;
