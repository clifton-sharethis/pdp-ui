import { useState } from "react";
import { toast } from "sonner";

import { API } from "@/lib/services/api";
import triggerDownload from "@/lib/utils/triggerDownload";

export function useDownloadApiSpec() {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const spec = await API.getOpenApiSpec();
      const blob = new Blob([JSON.stringify(spec, null, 2)], {
        type: "application/json",
      });
      triggerDownload(blob, "openapi.json");
    } catch {
      toast.error("Failed to download OpenAPI spec.");
    } finally {
      setIsDownloading(false);
    }
  };

  return { handleDownload, isDownloading };
}
