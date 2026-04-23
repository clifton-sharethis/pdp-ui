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
    if (!keyData?.clientSecret) return;
    navigator.clipboard.writeText(keyData.clientSecret).then(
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

    downloadCSV(headers, data, `client-key-${keyData.name}`);
  };

  const isConfidential = keyData?.clientType === "confidential";

  return (
    <Modal
      className="text-neutral-200"
      wrapperClassName="max-w-2xl"
      title="Client Secret Created"
      description=""
      onOpenChange={onOpenChange}
      {...props}
    >
      <div className="flex flex-col items-center gap-6 text-center">
        <p className="text-lg font-semibold text-mint">
          Save these credentials now! They will not be shown again.
          {isConfidential &&
            " Never expose client secrets in client-side code."}
        </p>

        <div className="flex items-center gap-2 rounded-md border border-neutral-400 px-4 py-3">
          <span className="font-semibold">Client Id:</span>
          <span className="max-w-[430px] truncate">{keyData?.clientId}</span>
          <Copy
            className="cursor-pointer"
            size={18}
            onClick={handleCopyClientId}
          />
        </div>

        <div className="flex items-center gap-2 rounded-md border border-neutral-400 px-4 py-3">
          <span className="font-semibold">Client Secret:</span>
          <span className="max-w-[430px] truncate">{keyData?.clientSecret}</span>
          <Copy
            className="cursor-pointer"
            size={18}
            onClick={handleCopyAccessKey}
          />
        </div>

        {isConfidential && keyData?.clientSecret && (
          <div className="flex items-center gap-2 rounded-md border border-neutral-400 px-4 py-3">
            <span className="font-semibold">Client Secret:</span>
            <span className="max-w-[430px] truncate">
              {keyData.clientSecret}
            </span>
            <Copy
              className="cursor-pointer"
              size={18}
              onClick={handleCopyClientSecret}
            />
          </div>
        )}

        {!isConfidential && keyData?.expiresAt && (
          <div className="text-sm text-neutral-400">
            This key expires on {dayjs(keyData.expiresAt).format("YYYY-MM-DD")}.
            You will need to regenerate it after expiration.
          </div>
        )}

        <Button preset="green" onClick={handleDownload}>
          Download Credentials
        </Button>
      </div>
    </Modal>
  );
};

export default ClientKeyDownloadModal;
