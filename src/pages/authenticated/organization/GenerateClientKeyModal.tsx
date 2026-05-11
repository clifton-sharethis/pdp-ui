import { useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { toast } from "sonner";

import Button from "@/components/Button";
import { Input } from "@/components/Input";
import Modal, { ModalProps } from "@/components/Modal";
import { API } from "@/lib/services/api";
import { ClientKey } from "@/models/ClientKey";
import { useUserStore } from "@/stores/use-user-store";

interface GenerateClientKeyModalProps extends Omit<ModalProps, "children"> {
  onGenerated: (key: ClientKey) => void;
}

const CLIENT_TYPE_PUBLIC = "public";

const GenerateClientKeyModal: React.FC<GenerateClientKeyModalProps> = ({
  onOpenChange,
  onGenerated,
  ...props
}) => {
  const queryClient = useQueryClient();
  const [keyName, setKeyName] = useState("");
  const [generating, setGenerating] = useState(false);

  const { currentOrganization, email } = useUserStore();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!keyName.trim()) {
      toast.error("Please enter a name for the API key.");
      return;
    }

    if (!currentOrganization?._id) {
      toast.error("No organization selected.");
      return;
    }

    setGenerating(true);

    try {
      const generatedKey = await API.generateOrganizationClientKey(
        currentOrganization._id,
        keyName.trim(),
        email,
        CLIENT_TYPE_PUBLIC
      );

      onGenerated(generatedKey);

      queryClient.invalidateQueries({
        queryKey: [
          "organizations",
          "active",
          "clientkeys",
          currentOrganization._id,
        ],
      });

      onOpenChange?.(false);
      setKeyName("");
    } catch {
      toast.error("Failed to generate API key, please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const handleClose = () => {
    onOpenChange?.(false);
    setKeyName("");
  };

  return (
    <Modal
      className="text-neutral-200"
      wrapperClassName="max-w-md"
      title="Create Client Credentials"
      description="Create new OAuth Client Credentials to access OAuth APIs"
      onOpenChange={handleClose}
      {...props}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div>
          <label className="block text-sm font-medium mb-1">Name</label>
          <Input
            className="w-full"
            placeholder="e.g., Production API, Development Test"
            required
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            requestFocusOnRender
          />
          <p className="text-xs text-neutral-400 mt-1">
            Give your API key a descriptive name to identify it later.
          </p>
        </div>

        <p className="text-sm text-neutral-300">
          This will generate a client credentials for SPA and mobile use cases.
        </p>

        <div className="flex justify-end gap-2">
          <Button type="button" preset="ghost" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={generating}>
            {generating ? "Generating..." : "Generate Client Credentials"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default GenerateClientKeyModal;
