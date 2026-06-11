import { useQuery } from "@tanstack/react-query";
import { Download, KeyRound, Server } from "lucide-react";
import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router";
import { toast } from "sonner";
import SwaggerUI from "swagger-ui-react";
import "swagger-ui-react/swagger-ui.css";

import Navbar from "@/components/Navbar";
import SimpleTooltip from "@/components/SimpleTooltip";
import { API } from "@/lib/services/api";
import triggerDownload from "@/lib/utils/triggerDownload";

export function ApiDocsPage() {
  const { data: spec, isLoading } = useQuery({
    queryKey: ["openapi-spec"],
    queryFn: () => API.getOpenApiSpec(),
  });

  const [isDownloadingSpec, setIsDownloadingSpec] = useState(false);

  const handleDownloadSpec = async () => {
    setIsDownloadingSpec(true);
    try {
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

  return (
    <>
      <Helmet>
        <title>Predactiv Data Platform - API Documentation</title>
      </Helmet>
      <Navbar>
        <div className="flex w-full items-center justify-between gap-2">
          <h2 className="text-h5 sb">API Documentation</h2>
          <div className="flex items-center gap-4">
            <Link
              to="/api-keys"
              className="flex items-center gap-1 text-sm text-royal hover:underline"
            >
              <KeyRound size={14} />
              API Keys
            </Link>
            <SimpleTooltip value="Download openapi.json">
              <button
                onClick={handleDownloadSpec}
                disabled={isDownloadingSpec || !spec}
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
      <div className="p-6">
        {isLoading && <div>Loading...</div>}
        {spec && <SwaggerUI spec={spec} />}
      </div>
    </>
  );
}
